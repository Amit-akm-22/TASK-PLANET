const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const { uploadImageBuffer, deleteCloudinaryImage } = require('../config/cloudinary');
const { hasValidImageSignature } = require('../middleware/uploadMiddleware');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/users/search?q=...
 * Searches users by name or username.
 */
async function searchUsers(req, res, next) {
  try {
    const query = String(req.query.q || '').trim();
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 10));

    if (!query) {
      return res.status(200).json({
        success: true,
        users: [],
      });
    }

    const regex = new RegExp(escapeRegex(query), 'i');
    const users = await User.find({
      $or: [{ name: regex }, { username: regex }],
    })
      .select('_id name username avatar createdAt')
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/users/:id
 * Returns public profile details (and email only for own profile) + post stats.
 */
async function getUserById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isOwner = req.user._id.toString() === user._id.toString();

    const statsAgg = await Post.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          totalLikesReceived: { $sum: { $size: '$likes' } },
          totalCommentsReceived: { $sum: { $size: '$comments' } },
        },
      },
    ]);

    const stats = statsAgg[0] || {
      totalPosts: 0,
      totalLikesReceived: 0,
      totalCommentsReceived: 0,
    };

    const safeUser = {
      _id: user._id,
      name: user.name,
      username: user.username,
      avatar: user.avatar || '',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      ...(isOwner ? { email: user.email } : {}),
    };

    return res.status(200).json({
      success: true,
      user: safeUser,
      stats: {
        totalPosts: stats.totalPosts,
        totalLikesReceived: stats.totalLikesReceived,
        totalCommentsReceived: stats.totalCommentsReceived,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/users/profile
 * Allows authenticated users to update their name and/or avatar (stored on Cloudinary).
 */
async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select('+avatarPublicId');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (req.body.name !== undefined) {
      const trimmedName = String(req.body.name).trim();
      if (trimmedName.length < 2 || trimmedName.length > 60) {
        return res.status(400).json({
          success: false,
          message: 'Full name must be between 2 and 60 characters.',
        });
      }
      user.name = trimmedName;
    }

    if (req.body.removeAvatar === 'true' || req.body.removeAvatar === true) {
      if (user.avatarPublicId) {
        await deleteCloudinaryImage(user.avatarPublicId);
      }
      user.avatar = '';
      user.avatarPublicId = '';
    }

    if (req.file) {
      if (!hasValidImageSignature(req.file.buffer)) {
        return res.status(400).json({
          success: false,
          message: 'Uploaded file is not a valid image.',
        });
      }

      const uploaded = await uploadImageBuffer(
        req.file.buffer,
        'taskplanet_social/avatars'
      );

      if (user.avatarPublicId) {
        await deleteCloudinaryImage(user.avatarPublicId);
      }

      user.avatar = uploaded.url;
      user.avatarPublicId = uploaded.publicId;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/users/:id/posts
 * Fetches paginated posts created by (or liked by) a given user.
 */
async function getUserPosts(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    const userExists = await User.exists({ _id: id });
    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const filterType = req.query.filter === 'liked' ? 'liked' : 'posts';

    const queryFilter = filterType === 'liked' ? { likes: id } : { user: id };

    const [posts, total] = await Promise.all([
      Post.find(queryFilter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', '_id name username avatar')
        .populate('likes', '_id name username avatar')
        .populate('comments.user', '_id name username avatar'),
      Post.countDocuments(queryFilter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return res.status(200).json({
      success: true,
      posts,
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
 * GET /api/users/suggestions?limit=12
 * Returns real community users from MongoDB (excluding the current user), prioritizing unfollowed users.
 */
async function getSuggestedUsers(req, res, next) {
  try {
    const limit = Math.min(25, Math.max(1, parseInt(req.query.limit, 10) || 12));

    const currentUser = await User.findById(req.user._id).select('+following').lean();
    const followingSet = new Set(
      (currentUser?.following || []).map((id) => id.toString())
    );

    const candidates = await User.find({ _id: { $ne: req.user._id } })
      .select('_id name username avatar createdAt')
      .sort({ createdAt: -1 })
      .limit(limit * 2)
      .lean();

    const users = candidates
      .map((u) => ({
        ...u,
        isFollowing: followingSet.has(u._id.toString()),
      }))
      .sort((a, b) => Number(a.isFollowing) - Number(b.isFollowing))
      .slice(0, limit);

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/users/:id/follow
 * Atomically toggles follow/unfollow for a target user inside the users collection.
 */
async function toggleFollow(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot follow yourself.',
      });
    }

    const targetExists = await User.exists({ _id: id });
    if (!targetExists) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const targetObjectId = new mongoose.Types.ObjectId(id);
    let following = false;

    let updated = await User.findOneAndUpdate(
      { _id: req.user._id, following: targetObjectId },
      { $pull: { following: targetObjectId } },
      { new: true }
    ).select('+following');

    if (!updated) {
      updated = await User.findOneAndUpdate(
        { _id: req.user._id, following: { $ne: targetObjectId } },
        { $addToSet: { following: targetObjectId } },
        { new: true }
      ).select('+following');
      following = true;
    }

    return res.status(200).json({
      success: true,
      following,
      followingCount: updated?.following?.length || 0,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  searchUsers,
  getSuggestedUsers,
  toggleFollow,
  getUserById,
  updateProfile,
  getUserPosts,
};
