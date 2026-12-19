const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const { uploadImageBuffer, deleteCloudinaryImage } = require('../config/cloudinary');
const { hasValidImageSignature } = require('../middleware/uploadMiddleware');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const POST_POPULATE = [
  { path: 'user', select: '_id name username avatar' },
  { path: 'likes', select: '_id name username avatar' },
  { path: 'comments.user', select: '_id name username avatar' },
];

/**
 * POST /api/posts
 * Creates a text-only, image-only, or text+image post (image stored in Cloudinary).
 */
async function createPost(req, res, next) {
  try {
    const rawText = req.body.text !== undefined ? String(req.body.text) : '';
    const trimmedText = rawText.trim();
    const category = req.body.category === 'promotion' ? 'promotion' : 'all';

    if (trimmedText.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Post text cannot exceed 2,000 characters.',
      });
    }

    if (!trimmedText && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'A post must contain either text or an image.',
      });
    }

    let imageUrl = '';
    let imagePublicId = '';

    if (req.file) {
      if (!hasValidImageSignature(req.file.buffer)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or corrupted image file.',
        });
      }

      const uploaded = await uploadImageBuffer(
        req.file.buffer,
        'taskplanet_social/posts'
      );
      imageUrl = uploaded.url;
      imagePublicId = uploaded.publicId;
    }

    const createdPost = await Post.create({
      user: req.user._id,
      text: trimmedText,
      image: imageUrl,
      imagePublicId,
      category,
    });

    const populatedPost = await Post.findById(createdPost._id).populate(POST_POPULATE);

    return res.status(201).json({
      success: true,
      message: 'Post published successfully.',
      post: populatedPost,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts
 * Fetches paginated posts with optional search query and feed filter/sort tab.
 */
async function getPosts(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const search = String(req.query.search || '').trim();
    const tab = String(req.query.tab || 'all');

    const matchFilter = {};
    let matchedUsers = [];

    if (tab === 'promotions') {
      matchFilter.category = 'promotion';
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      matchedUsers = await User.find({
        $or: [{ name: regex }, { username: regex }],
      })
        .select('_id name username avatar')
        .limit(8)
        .lean();

      const matchedUserIds = matchedUsers.map((u) => u._id);
      matchFilter.$or = [{ text: regex }];
      if (matchedUserIds.length > 0) {
        matchFilter.$or.push({ user: { $in: matchedUserIds } });
      }
    }

    let posts;
    const total = await Post.countDocuments(matchFilter);

    if (tab === 'mostLiked' || tab === 'mostCommented') {
      const sortField = tab === 'mostLiked' ? 'likesCount' : 'commentsCount';
      const aggregated = await Post.aggregate([
        { $match: matchFilter },
        {
          $addFields: {
            likesCount: { $size: '$likes' },
            commentsCount: { $size: '$comments' },
          },
        },
        { $sort: { [sortField]: -1, createdAt: -1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        { $project: { _id: 1 } },
      ]);

      const ids = aggregated.map((doc) => doc._id);
      const fetched = await Post.find({ _id: { $in: ids } }).populate(POST_POPULATE);
      const byId = new Map(fetched.map((p) => [p._id.toString(), p]));
      posts = ids.map((id) => byId.get(id.toString())).filter(Boolean);
    } else {
      posts = await Post.find(matchFilter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate(POST_POPULATE);
    }

    const totalPages = Math.ceil(total / limit) || 1;

    return res.status(200).json({
      success: true,
      posts,
      matchedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts/:id
 * Fetches a single post with populated user, likes, and comments.
 */
async function getPostById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      });
    }

    const post = await Post.findById(id).populate(POST_POPULATE);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    return res.status(200).json({
      success: true,
      post,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/posts/:id
 * Deletes a post (owner only) and removes its image from Cloudinary if applicable.
 */
async function deletePost(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this post.',
      });
    }

    if (post.imagePublicId) {
      await deleteCloudinaryImage(post.imagePublicId);
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Post deleted successfully.',
      deletedPostId: id,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/like
 * Atomically toggles like/unlike for the authenticated user without duplicates.
 */
async function toggleLike(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      });
    }

    let liked = false;

    // Step 1: Try removing existing like atomically
    let updatedPost = await Post.findOneAndUpdate(
      { _id: id, likes: req.user._id },
      { $pull: { likes: req.user._id } },
      { new: true }
    ).populate('likes', '_id name username avatar');

    if (!updatedPost) {
      // Step 2: Otherwise add user ID atomically using $addToSet
      updatedPost = await Post.findOneAndUpdate(
        { _id: id, likes: { $ne: req.user._id } },
        { $addToSet: { likes: req.user._id } },
        { new: true }
      ).populate('likes', '_id name username avatar');

      if (!updatedPost) {
        return res.status(404).json({
          success: false,
          message: 'Post not found.',
        });
      }
      liked = true;
    }

    return res.status(200).json({
      success: true,
      liked,
      likesCount: updatedPost.likes.length,
      likes: updatedPost.likes,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts/:id/likes
 * Returns the list of users who liked a post.
 */
async function getPostLikes(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      });
    }

    const post = await Post.findById(id)
      .select('likes')
      .populate('likes', '_id name username avatar');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    return res.status(200).json({
      success: true,
      likesCount: post.likes.length,
      likes: post.likes,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createPost,
  getPosts,
  getPostById,
  deletePost,
  toggleLike,
  getPostLikes,
};
