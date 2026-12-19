const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Post = require('./models/Post');

const DEMO_USERS = [
  {
    name: 'Priya Sharma',
    username: 'priya_sharma',
    email: 'priya@taskplanet.demo',
    password: 'DemoUser123!',
  },
  {
    name: 'Rahul Verma',
    username: 'rahul_verma',
    email: 'rahul@taskplanet.demo',
    password: 'DemoUser123!',
  },
  {
    name: 'Sneha Kulkarni',
    username: 'sneha_k',
    email: 'sneha@taskplanet.demo',
    password: 'DemoUser123!',
  },
  {
    name: 'Arjun Mehta',
    username: 'arjun_mehta',
    email: 'arjun@taskplanet.demo',
    password: 'DemoUser123!',
  },
  {
    name: 'Neha Kapoor',
    username: 'neha_kapoor',
    email: 'neha@taskplanet.demo',
    password: 'DemoUser123!',
  },
];

async function ensureUser(userData) {
  let user = await User.findOne({
    $or: [{ email: userData.email }, { username: userData.username }],
  });
  if (!user) {
    user = await User.create(userData);
  }
  return user;
}

async function seedDatabase() {
  await connectDB(process.env.MONGODB_URI);
  console.log('Connected to MongoDB for seeding');

  const [priya, rahul, sneha, arjun, neha] = await Promise.all(
    DEMO_USERS.map((u) => ensureUser(u))
  );

  const demoUserIds = [priya._id, rahul._id, sneha._id, arjun._id, neha._id];
  const existingDemoPosts = await Post.countDocuments({ user: { $in: demoUserIds } });
  if (existingDemoPosts > 0) {
    console.log(
      `Database already has ${existingDemoPosts} demo post(s). Skipping duplicate seed.`
    );
    await mongoose.connection.close();
    return;
  }

  const now = Date.now();
  const minutesAgo = (mins) => new Date(now - mins * 60 * 1000);

  const samplePosts = [
    {
      user: priya._id,
      text: 'Just finished today’s TaskPlanet micro-tasks and claimed +100 bonus points on my first post! What is everyone working on today? 🚀✨',
      category: 'all',
      likes: [rahul._id, sneha._id, arjun._id, neha._id, priya._id],
      comments: [
        {
          user: rahul._id,
          text: 'Nice streak Priya! Going for the 15/15 engagement target today.',
          createdAt: minutesAgo(14),
        },
        {
          user: sneha._id,
          text: 'Same here, just hit 125 points so far!',
          createdAt: minutesAgo(9),
        },
        {
          user: arjun._id,
          text: 'Keep it going! The daily reward bar fills up super fast.',
          createdAt: minutesAgo(5),
        },
        {
          user: neha._id,
          text: 'Congrats! Consistency really pays off here 🙌',
          createdAt: minutesAgo(2),
        },
      ],
      createdAt: minutesAgo(18),
    },
    {
      user: rahul._id,
      text: 'Weekend Creator Boost is live! Share your referral campaigns or product launches under the Promotions tab to reach more TaskPlanet members. 🔥📢',
      category: 'promotion',
      likes: [priya._id, sneha._id, arjun._id, neha._id],
      comments: [
        {
          user: priya._id,
          text: 'Pinned this for my weekend promo campaign. Thanks for sharing!',
          createdAt: minutesAgo(42),
        },
        {
          user: arjun._id,
          text: 'Love the Promotions filter tab — super easy to discover active offers.',
          createdAt: minutesAgo(31),
        },
      ],
      createdAt: minutesAgo(55),
    },
    {
      user: sneha._id,
      text: 'Quick tip for new creators: meaningful comments and genuine feedback get way more profile visits than spammy links. Let’s build a helpful community! 💡🙌',
      category: 'all',
      likes: [priya._id, rahul._id, neha._id],
      comments: [
        {
          user: priya._id,
          text: '100% agree! Quality engagement always wins.',
          createdAt: minutesAgo(110),
        },
        {
          user: rahul._id,
          text: 'Great advice for anyone starting out this week.',
          createdAt: minutesAgo(95),
        },
        {
          user: arjun._id,
          text: 'Bookmarking this reminder 👍',
          createdAt: minutesAgo(80),
        },
      ],
      createdAt: minutesAgo(135),
    },
    {
      user: arjun._id,
      text: 'Special 48-Hour App Review Challenge: test our new productivity checklist template and drop your honest feedback in the comments to earn bonus community rewards! ⭐🎯',
      category: 'promotion',
      likes: [priya._id, sneha._id, neha._id],
      comments: [
        {
          user: sneha._id,
          text: 'Tried the checklist earlier — clean UI and super smooth on mobile.',
          createdAt: minutesAgo(260),
        },
        {
          user: neha._id,
          text: 'Left my feedback too! Really helpful layout.',
          createdAt: minutesAgo(220),
        },
      ],
      createdAt: minutesAgo(310),
    },
    {
      user: neha._id,
      text: 'Built a tiny habit tracker this evening to stay consistent with daily learning and TaskPlanet check-ins. Drop your favorite productivity tip below! 📝✅',
      category: 'all',
      likes: [priya._id, rahul._id],
      comments: [
        {
          user: priya._id,
          text: 'Two-minute rule + time blocking works wonders for me!',
          createdAt: minutesAgo(420),
        },
        {
          user: sneha._id,
          text: 'Keeping a daily checklist right on my desk helps a lot.',
          createdAt: minutesAgo(390),
        },
      ],
      createdAt: minutesAgo(460),
    },
    {
      user: priya._id,
      text: 'Morning coffee + checking the TaskPlanet leaderboard before starting deep work. Wishing everyone a productive weekend! ☕💻',
      category: 'all',
      likes: [arjun._id, neha._id],
      comments: [
        {
          user: rahul._id,
          text: 'Have a great weekend, Priya!',
          createdAt: minutesAgo(680),
        },
      ],
      createdAt: minutesAgo(720),
    },
  ];

  await Post.insertMany(samplePosts);
  console.log(
    `Seeded ${DEMO_USERS.length} demo users and ${samplePosts.length} posts with likes & comments.`
  );

  await mongoose.connection.close();
}

seedDatabase().catch(async (err) => {
  console.error('Seed failed:', err.message);
  try {
    await mongoose.connection.close();
  } catch {
    // Ignore close error
  }
  process.exit(1);
});
