const express = require('express');
const {
  createPost,
  getPosts,
  getPostById,
  deletePost,
  toggleLike,
  getPostLikes,
} = require('../controllers/postController');
const { addComment, getComments } = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getPosts).post(upload.single('image'), createPost);

router.route('/:id').get(getPostById).delete(deletePost);

router.post('/:id/like', toggleLike);
router.get('/:id/likes', getPostLikes);

router.route('/:id/comments').get(getComments).post(addComment);

module.exports = router;
