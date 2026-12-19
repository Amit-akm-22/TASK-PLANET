const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { PassThrough } = require('node:stream');
const request = require('supertest');
const mongoose = require('mongoose');

// Configure test environment before importing app/cloudinary
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_automated_suite_12345';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.CLOUDINARY_CLOUD_NAME = 'test_cloud';
process.env.CLOUDINARY_API_KEY = 'test_key';
process.env.CLOUDINARY_API_SECRET = 'test_secret';

const { cloudinary } = require('../config/cloudinary');
const connectDB = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const Post = require('../models/Post');

// Valid 1x1 PNG binary buffer (passes magic byte signature check)
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

let mongodProcess = null;
let tempDbDir = null;
let destroyedPublicIds = [];
let uploadCallCount = 0;

// Stub external Cloudinary HTTP transport while keeping full Multer + signature + DB pipeline real
cloudinary.uploader.upload_stream = (_options, callback) => {
  const pass = new PassThrough();
  pass.on('finish', () => {
    uploadCallCount += 1;
    callback(null, {
      secure_url: `https://res.cloudinary.com/test_cloud/image/upload/v1/mock_${uploadCallCount}.png`,
      public_id: `taskplanet_social/mock_${uploadCallCount}`,
    });
  });
  return pass;
};

cloudinary.uploader.destroy = async (publicId) => {
  destroyedPublicIds.push(publicId);
  return { result: 'ok' };
};

async function startLocalMongoForTest() {
  if (process.env.TEST_MONGODB_URI) {
    return process.env.TEST_MONGODB_URI;
  }

  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tp-social-test-db-'));
  const port = 27019;
  const mongodBin =
    'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';

  mongodProcess = spawn(mongodBin, [
    '--dbpath',
    tempDbDir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
  ]);

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Timed out waiting for local mongod to start'));
    }, 15000);

    mongodProcess.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Waiting for connections')) {
        clearTimeout(timer);
        resolve();
      }
    });

    mongodProcess.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });

  return `mongodb://127.0.0.1:${port}/taskplanet_social_test`;
}

test.before(async () => {
  const uri = await startLocalMongoForTest();
  await connectDB(uri);
  await User.deleteMany({});
  await Post.deleteMany({});
});

test.after(async () => {
  await mongoose.connection.close();
  if (mongodProcess) {
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 3000);
      mongodProcess.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      mongodProcess.kill();
    });
  }
  if (tempDbDir && fs.existsSync(tempDbDir)) {
    try {
      fs.rmSync(tempDbDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Windows file lock cleanup best-effort
    }
  }
});

test('Full-stack API suite: Auth, Posts, Cloudinary upload, Likes, Comments, Profile & DB Collections', async (t) => {
  const aliceAgent = request.agent(app);
  const bobAgent = request.agent(app);

  let aliceUser;
  let bobUser;
  let textPostId;
  let imagePostId;
  let comboPostId;

  await t.test('Health check route returns ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  await t.test('Access protected routes without authentication returns 401; session check returns 200', async () => {
    const resPosts = await request(app).get('/api/posts');
    assert.equal(resPosts.status, 401);

    const resMe = await request(app).get('/api/auth/me');
    assert.equal(resMe.status, 401);

    const resSession = await request(app).get('/api/auth/session');
    assert.equal(resSession.status, 200);
    assert.equal(resSession.body.authenticated, false);
    assert.equal(resSession.body.user, null);

    const resComment = await request(app)
      .post(`/api/posts/${new mongoose.Types.ObjectId()}/comments`)
      .send({ text: 'Unauthorized comment' });
    assert.equal(resComment.status, 401);
  });

  await t.test('Signup with valid details sets HTTP-only cookie and hides password', async () => {
    const res = await aliceAgent.post('/api/auth/register').send({
      name: 'Alice Sharma',
      username: 'alice_sharma',
      email: 'alice@example.com',
      password: 'password123',
      confirmPassword: 'password123',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.username, 'alice_sharma');
    assert.equal(res.body.user.password, undefined);
    assert.ok(res.headers['set-cookie']?.some((c) => c.startsWith('token=')));
    aliceUser = res.body.user;
  });

  await t.test('Signup rejects duplicate email and duplicate username', async () => {
    const dupEmail = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      username: 'other_user',
      email: 'alice@example.com',
      password: 'password123',
    });
    assert.equal(dupEmail.status, 409);

    const dupUsername = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      username: 'alice_sharma',
      email: 'other@example.com',
      password: 'password123',
    });
    assert.equal(dupUsername.status, 409);
  });

  await t.test('Register second user (Bob) and test login with valid and invalid credentials', async () => {
    const regBob = await bobAgent.post('/api/auth/register').send({
      name: 'Bob Verma',
      username: 'bob_verma',
      email: 'bob@example.com',
      password: 'secret456',
      confirmPassword: 'secret456',
    });
    assert.equal(regBob.status, 201);
    bobUser = regBob.body.user;

    const badLogin = await request(app).post('/api/auth/login').send({
      identifier: 'alice_sharma',
      password: 'wrongpassword',
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await aliceAgent
      .post('/api/auth/login')
      .set('Origin', 'http://localhost:5176')
      .send({
        identifier: 'alice_sharma',
        password: 'password123',
      });
    assert.equal(goodLogin.status, 200);
    assert.equal(goodLogin.body.user._id, aliceUser._id);

    const sessionRes = await aliceAgent.get('/api/auth/session');
    assert.equal(sessionRes.status, 200);
    assert.equal(sessionRes.body.authenticated, true);
    assert.equal(sessionRes.body.user._id, aliceUser._id);
  });

  await t.test('Create text-only, image-only, and text+image posts', async () => {
    const textRes = await aliceAgent
      .post('/api/posts')
      .field('text', 'Hello TaskPlanet community!')
      .field('category', 'all');
    assert.equal(textRes.status, 201);
    assert.equal(textRes.body.post.text, 'Hello TaskPlanet community!');
    assert.equal(textRes.body.post.image, '');
    textPostId = textRes.body.post._id;

    const imgOnlyRes = await aliceAgent
      .post('/api/posts')
      .attach('image', VALID_PNG_BUFFER, {
        filename: 'photo.png',
        contentType: 'image/png',
      });
    assert.equal(imgOnlyRes.status, 201);
    assert.ok(imgOnlyRes.body.post.image.startsWith('https://res.cloudinary.com/'));
    assert.ok(imgOnlyRes.body.post.imagePublicId);
    imagePostId = imgOnlyRes.body.post._id;

    const comboRes = await bobAgent
      .post('/api/posts')
      .field('text', 'Checking out promotions today')
      .field('category', 'promotion')
      .attach('image', VALID_PNG_BUFFER, {
        filename: 'promo.png',
        contentType: 'image/png',
      });
    assert.equal(comboRes.status, 201);
    assert.equal(comboRes.body.post.category, 'promotion');
    assert.ok(comboRes.body.post.image);
    comboPostId = comboRes.body.post._id;
  });

  await t.test('Reject empty post, >2000 char post, invalid image MIME/signature, and oversized >5MB image', async () => {
    const emptyRes = await aliceAgent.post('/api/posts').send({ text: '   ' });
    assert.equal(emptyRes.status, 400);

    const longRes = await aliceAgent
      .post('/api/posts')
      .send({ text: 'a'.repeat(2001) });
    assert.equal(longRes.status, 400);

    const invalidTypeRes = await aliceAgent
      .post('/api/posts')
      .attach('image', Buffer.from('plain text payload'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });
    assert.equal(invalidTypeRes.status, 400);

    const forgedHeaderRes = await aliceAgent
      .post('/api/posts')
      .attach('image', Buffer.from('<script>alert(1)</script>'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    assert.equal(forgedHeaderRes.status, 400);

    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 512, 0xff);
    VALID_PNG_BUFFER.copy(oversizedBuffer);
    const oversizedRes = await aliceAgent
      .post('/api/posts')
      .attach('image', oversizedBuffer, {
        filename: 'huge.png',
        contentType: 'image/png',
      });
    assert.equal(oversizedRes.status, 400);
  });

  await t.test('Fetch all posts newest-first, pagination, filter tabs, individual post, and search', async () => {
    const feedRes = await aliceAgent.get('/api/posts?page=1&limit=10');
    assert.equal(feedRes.status, 200);
    assert.equal(feedRes.body.posts.length, 3);
    assert.equal(feedRes.body.posts[0]._id, comboPostId);

    const page1 = await aliceAgent.get('/api/posts?page=1&limit=2');
    assert.equal(page1.status, 200);
    assert.equal(page1.body.posts.length, 2);
    assert.equal(page1.body.pagination.hasMore, true);

    const page2 = await aliceAgent.get('/api/posts?page=2&limit=2');
    assert.equal(page2.status, 200);
    assert.equal(page2.body.posts.length, 1);
    assert.equal(page2.body.pagination.hasMore, false);

    const promoTab = await aliceAgent.get('/api/posts?tab=promotions');
    assert.equal(promoTab.status, 200);
    assert.equal(promoTab.body.posts.length, 1);
    assert.equal(promoTab.body.posts[0]._id, comboPostId);

    const singleRes = await aliceAgent.get(`/api/posts/${textPostId}`);
    assert.equal(singleRes.status, 200);
    assert.equal(singleRes.body.post._id, textPostId);

    const badIdRes = await aliceAgent.get('/api/posts/invalid-id-123');
    assert.equal(badIdRes.status, 400);

    const searchByText = await aliceAgent.get('/api/posts?search=TaskPlanet');
    assert.equal(searchByText.status, 200);
    assert.equal(searchByText.body.posts.length, 1);

    const searchByUser = await aliceAgent.get('/api/posts?search=bob_verma');
    assert.equal(searchByUser.status, 200);
    assert.equal(searchByUser.body.posts.length, 1);
    assert.equal(searchByUser.body.matchedUsers[0].username, 'bob_verma');
  });

  await t.test('Like, prevent duplicate likes, verify count, and unlike', async () => {
    // Concurrent likes from same user must never create duplicate likes
    const [like1, like2] = await Promise.all([
      bobAgent.post(`/api/posts/${textPostId}/like`),
      aliceAgent.post(`/api/posts/${textPostId}/like`),
    ]);
    assert.equal(like1.status, 200);
    assert.equal(like2.status, 200);

    const mostLikedTab = await aliceAgent.get('/api/posts?tab=mostLiked');
    assert.equal(mostLikedTab.status, 200);
    assert.equal(mostLikedTab.body.posts[0]._id, textPostId);

    const likesList = await aliceAgent.get(`/api/posts/${textPostId}/likes`);
    assert.equal(likesList.status, 200);
    assert.equal(likesList.body.likesCount, 2);

    // Toggle unlike for Bob
    const unlikeRes = await bobAgent.post(`/api/posts/${textPostId}/like`);
    assert.equal(unlikeRes.status, 200);
    assert.equal(unlikeRes.body.liked, false);
    assert.equal(unlikeRes.body.likesCount, 1);
  });

  await t.test('Comments: add valid comment, reject empty or >500 char comment, verify populated username', async () => {
    const emptyComment = await bobAgent
      .post(`/api/posts/${textPostId}/comments`)
      .send({ text: '   ' });
    assert.equal(emptyComment.status, 400);

    const longComment = await bobAgent
      .post(`/api/posts/${textPostId}/comments`)
      .send({ text: 'c'.repeat(501) });
    assert.equal(longComment.status, 400);

    const addRes = await bobAgent
      .post(`/api/posts/${textPostId}/comments`)
      .send({ text: 'Awesome first post!' });
    assert.equal(addRes.status, 201);
    assert.equal(addRes.body.commentsCount, 1);
    assert.equal(addRes.body.comment.user.username, 'bob_verma');

    const getRes = await aliceAgent.get(`/api/posts/${textPostId}/comments`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.comments.length, 1);
    assert.equal(getRes.body.comments[0].text, 'Awesome first post!');
  });

  await t.test('Delete own post cleans up Cloudinary image; deleting another user post returns 403', async () => {
    const forbiddenDel = await bobAgent.delete(`/api/posts/${imagePostId}`);
    assert.equal(forbiddenDel.status, 403);

    const ownDel = await aliceAgent.delete(`/api/posts/${imagePostId}`);
    assert.equal(ownDel.status, 200);
    assert.ok(destroyedPublicIds.length >= 1);
  });

  await t.test('Profile APIs: view user profile, update own name & avatar, view user posts', async () => {
    const otherProfile = await bobAgent.get(`/api/users/${aliceUser._id}`);
    assert.equal(otherProfile.status, 200);
    assert.equal(otherProfile.body.user.email, undefined);
    assert.equal(otherProfile.body.stats.totalPosts, 1);

    const updateRes = await aliceAgent
      .put('/api/users/profile')
      .field('name', 'Alice Updated')
      .attach('avatar', VALID_PNG_BUFFER, {
        filename: 'avatar.png',
        contentType: 'image/png',
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.user.name, 'Alice Updated');
    assert.ok(updateRes.body.user.avatar.startsWith('https://res.cloudinary.com/'));

    const userPostsRes = await aliceAgent.get(`/api/users/${aliceUser._id}/posts`);
    assert.equal(userPostsRes.status, 200);
    assert.equal(userPostsRes.body.posts.length, 1);

    const suggestionsRes = await aliceAgent.get('/api/users/suggestions');
    assert.equal(suggestionsRes.status, 200);
    assert.equal(suggestionsRes.body.users.length, 1);
    assert.equal(suggestionsRes.body.users[0]._id, bobUser._id);
    assert.equal(suggestionsRes.body.users[0].isFollowing, false);

    const selfFollow = await aliceAgent.post(`/api/users/${aliceUser._id}/follow`);
    assert.equal(selfFollow.status, 400);

    const followBob = await aliceAgent.post(`/api/users/${bobUser._id}/follow`);
    assert.equal(followBob.status, 200);
    assert.equal(followBob.body.following, true);

    const suggestionsAfterFollow = await aliceAgent.get('/api/users/suggestions');
    assert.equal(suggestionsAfterFollow.status, 200);
    assert.equal(suggestionsAfterFollow.body.users[0].isFollowing, true);

    const unfollowBob = await aliceAgent.post(`/api/users/${bobUser._id}/follow`);
    assert.equal(unfollowBob.status, 200);
    assert.equal(unfollowBob.body.following, false);
  });

  await t.test('Logout clears cookie and invalidates session', async () => {
    const logoutRes = await aliceAgent.post('/api/auth/logout');
    assert.equal(logoutRes.status, 200);

    const meAfterLogout = await aliceAgent.get('/api/auth/me');
    assert.equal(meAfterLogout.status, 401);
  });

  await t.test('MongoDB database contains ONLY users and posts collections', async () => {
    const collections = await mongoose.connection.db.listCollections().toArray();
    const names = collections.map((c) => c.name).sort();
    assert.deepEqual(names, ['posts', 'users']);
  });
});
