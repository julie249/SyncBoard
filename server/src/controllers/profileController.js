import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { Card } from '../models/Card.js';
import { Activity } from '../models/Activity.js';
import { generateToken, setAuthCookie } from '../utils/tokens.js';

export const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Aggregate user task statistics
    const assignedCards = await Card.find({
      assignedTo: user._id,
      archived: false
    }).populate('list', 'name').populate('board', 'name');

    const totalAssigned = assignedCards.length;
    let completedCount = 0;
    let overdueCount = 0;
    const now = new Date();

    assignedCards.forEach((c) => {
      const isCompleted = c.list?.name?.toLowerCase().includes('done') || c.list?.name?.toLowerCase().includes('complete');
      if (isCompleted) {
        completedCount++;
      } else if (c.dueDate && new Date(c.dueDate) < now) {
        overdueCount++;
      }
    });

    const pendingCount = totalAssigned - completedCount;

    // Recent activity
    const recentActivities = await Activity.find({ actor: user._id })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('workspace', 'name')
      .populate('board', 'name');

    return res.status(200).json({
      success: true,
      profile: user,
      stats: {
        totalAssigned,
        completedCount,
        pendingCount,
        overdueCount,
        completionRate: totalAssigned > 0 ? Math.round((completedCount / totalAssigned) * 100) : 0
      },
      recentActivities
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, username, title, bio, location, website, socialLinks, theme } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Check username uniqueness if changed
    if (username && username.toLowerCase() !== user.username) {
      const cleanUsername = username.toLowerCase().trim();
      const existing = await User.findOne({ username: cleanUsername });
      if (existing && existing._id.toString() !== user._id.toString()) {
        return res.status(409).json({
          success: false,
          message: 'Username is already taken by another user'
        });
      }
      user.username = cleanUsername;
    }

    if (name) user.name = name.trim();
    if (title !== undefined) user.title = title.trim();
    if (bio !== undefined) user.bio = bio.trim();
    if (location !== undefined) user.location = location.trim();
    if (website !== undefined) user.website = website.trim();
    if (theme && ['light', 'dark', 'system'].includes(theme)) user.theme = theme;

    if (socialLinks && typeof socialLinks === 'object') {
      user.socialLinks = {
        github: socialLinks.github?.trim() || '',
        linkedin: socialLinks.linkedin?.trim() || '',
        twitter: socialLinks.twitter?.trim() || ''
      };
    }

    await user.save();

    const updatedUser = await User.findById(user._id).select('-passwordHash');

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

export const uploadAvatar = async (req, res, next) => {
  try {
    const { avatar } = req.body;
    if (!avatar || typeof avatar !== 'string') {
      return res.status(400).json({ success: false, message: 'Valid avatar image is required' });
    }

    // Validate image format and size
    if (avatar.startsWith('data:image/')) {
      const mimeMatch = avatar.match(/^data:(image\/(jpeg|png|webp|gif));base64,/);
      if (!mimeMatch) {
        return res.status(400).json({
          success: false,
          message: 'Only JPG, PNG, WEBP, and GIF images are allowed'
        });
      }

      // Estimate base64 byte size
      const stringLength = avatar.length - avatar.indexOf(',') - 1;
      const sizeInBytes = 4 * Math.ceil(stringLength / 3) * 0.5624896334383812;
      if (sizeInBytes > 2 * 1024 * 1024) {
        return res.status(400).json({
          success: false,
          message: 'Image size exceeds maximum limit of 2MB'
        });
      }
    } else if (!avatar.startsWith('http://') && !avatar.startsWith('https://')) {
      return res.status(400).json({
        success: false,
        message: 'Avatar must be a valid image URL or base64 image data'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar },
      { new: true }
    ).select('-passwordHash');

    return res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully',
      user
    });
  } catch (error) {
    next(error);
  }
};

export const removeAvatar = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: '' },
      { new: true }
    ).select('-passwordHash');

    return res.status(200).json({
      success: true,
      message: 'Profile picture removed successfully',
      user
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long'
      });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.sessionVersion = (user.sessionVersion || 1) + 1;
    await user.save();

    // Issue refreshed token with the incremented sessionVersion
    const newToken = generateToken(user._id, user.sessionVersion);
    setAuthCookie(res, newToken);

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully. Active sessions refreshed.',
      token: newToken
    });
  } catch (error) {
    next(error);
  }
};

export const requestEmailChange = async (req, res, next) => {
  try {
    const { newEmail } = req.body;
    if (!newEmail || !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(newEmail)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
    }

    const normalized = newEmail.toLowerCase().trim();
    if (normalized === req.user.email) {
      return res.status(400).json({ success: false, message: 'New email matches your current email' });
    }

    const existing = await User.findOne({ email: normalized });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email is already registered to another account' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await User.findByIdAndUpdate(req.user._id, {
      pendingEmail: normalized,
      emailVerificationToken: tokenHash,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    console.log(`[Email Change] Verification token for ${normalized}: ${rawToken}`);

    return res.status(200).json({
      success: true,
      message: 'Email change verification code dispatched.',
      devVerificationToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmailChange = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification token is required' });
    }

    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const user = await User.findOne({
      _id: req.user._id,
      emailVerificationToken: tokenHash,
      emailVerificationExpires: { $gt: new Date() }
    });

    if (!user || !user.pendingEmail) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired email verification token'
      });
    }

    user.email = user.pendingEmail;
    user.pendingEmail = null;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Email address successfully updated and verified',
      user: {
        id: user._id,
        email: user.email,
        name: user.name
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateNotificationPreferences = async (req, res, next) => {
  try {
    const { preferences } = req.body;
    if (!preferences || typeof preferences !== 'object') {
      return res.status(400).json({ success: false, message: 'Preferences object required' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.notificationPreferences = {
      ...user.notificationPreferences,
      ...preferences
    };

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Notification preferences updated',
      preferences: user.notificationPreferences
    });
  } catch (error) {
    next(error);
  }
};
