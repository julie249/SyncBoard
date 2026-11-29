import { verifyToken } from '../utils/tokens.js';
import { User } from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    let token = null;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, no authentication token provided'
      });
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, invalid or expired token'
      });
    }

    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists'
      });
    }

    // Check account status
    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: `Account is suspended. ${user.suspendedReason ? 'Reason: ' + user.suspendedReason : 'Please contact administrator.'}`
      });
    }

    if (user.status === 'deleted') {
      return res.status(401).json({
        success: false,
        message: 'This account has been deactivated.'
      });
    }

    // Check session version if present in token
    if (decoded.sessionVersion && user.sessionVersion && decoded.sessionVersion !== user.sessionVersion) {
      return res.status(401).json({
        success: false,
        message: 'Session has expired or was revoked. Please log in again.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({
      success: false,
      message: 'Not authorized'
    });
  }
};

export const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.systemRole !== 'SUPER_ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Super Admin privileges required'
    });
  }
  next();
};
