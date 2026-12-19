const mongoose = require('mongoose');
const Post = require('../models/Post');

/**
 * POST /api/posts/:id/comments
 * Adds an embedded comment to a post by the authenticated user.
 */
async function addComment(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      });
    }

    const rawText = req.body.text !== undefined ? String(req.body.text) : '';
    const trimmedText = rawText.trim();

    if (!trimmedText) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty.',
      });
    }

    if (trimmedText.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot exceed 500 characters.',
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    post.comments.push({
      user: req.user._id,
      text: trimmedText,
      createdAt: new Date(),
    });

    await post.save();
    await post.populate('comments.user', '_id name username avatar');

    const newComment = post.comments[post.comments.length - 1];

    return res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      comment: newComment,
      comments: post.comments,
      commentsCount: post.comments.length,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts/:id/comments
 * Fetches populated comments embedded in a post.
 */
async function getComments(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.',
      });
    }

    const post = await Post.findById(id)
      .select('comments')
      .populate('comments.user', '_id name username avatar');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    return res.status(200).json({
      success: true,
      commentsCount: post.comments.length,
      comments: post.comments,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  addComment,
  getComments,
};
