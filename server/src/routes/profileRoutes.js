import express from 'express';
import {
  getMyProfile,
  updateProfile,
  uploadAvatar,
  removeAvatar,
  changePassword,
  requestEmailChange,
  verifyEmailChange,
  updateNotificationPreferences
} from '../controllers/profileController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/me', getMyProfile);
router.put('/me', updateProfile);
router.post('/avatar', uploadAvatar);
router.delete('/avatar', removeAvatar);
router.put('/password', changePassword);
router.post('/email-change', requestEmailChange);
router.post('/verify-email', verifyEmailChange);
router.put('/notifications', updateNotificationPreferences);

export default router;
