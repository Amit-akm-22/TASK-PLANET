const express = require('express');
const {
  searchUsers,
  getUserById,
  updateProfile,
  getUserPosts,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/search', searchUsers);
router.put('/profile', upload.single('avatar'), updateProfile);
router.get('/:id', getUserById);
router.get('/:id/posts', getUserPosts);

module.exports = router;
