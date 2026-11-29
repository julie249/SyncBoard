import crypto from 'crypto';
import { User } from '../models/User.js';
import { Workspace } from '../models/Workspace.js';
import { Board } from '../models/Board.js';
import { Card } from '../models/Card.js';
import { AuditLog } from '../models/AuditLog.js';
import { Announcement } from '../models/Announcement.js';
import { PasswordReset } from '../models/PasswordReset.js';

// Helper to log administrative actions
export const createAuditLog = async ({
  actorId,
  action,
  targetType,
  targetId,
  description,
  metadata = {},
  req = null
}) => {
  try {
    await AuditLog.create({
      actor: actorId,
      action,
      targetType,
      targetId: targetId ? targetId.toString() : null,
      description,
      metadata,
      ipAddress: req?.ip || req?.connection?.remoteAddress || '',
      userAgent: req?.headers['user-agent'] || ''
    });
  } catch (err) {
    console.error('[AuditLog] Error writing audit record:', err);
  }
};

export const getPlatformMetrics = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      newRegistrations,
      totalWorkspaces,
      activeWorkspaces,
      totalBoards,
      cards
    ] = await Promise.all([
      User.countDocuments({ status: { $ne: 'deleted' } }),
      User.countDocuments({ status: 'active' }),
      User.countDocuments({ status: 'suspended' }),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Workspace.countDocuments(),
      Workspace.countDocuments({ status: 'active' }),
      Board.countDocuments(),
      Card.find({ archived: false }).populate('list', 'name')
    ]);

    const totalTasks = cards.length;
    let completedTasks = 0;
    let overdueTasks = 0;
    const now = new Date();

    const priorityCounts = { Low: 0, Medium: 0, High: 0, Urgent: 0 };

    cards.forEach((c) => {
      if (priorityCounts[c.priority] !== undefined) {
        priorityCounts[c.priority]++;
      }
      const isCompleted = c.list?.name?.toLowerCase().includes('done') || c.list?.name?.toLowerCase().includes('complete');
      if (isCompleted) {
        completedTasks++;
      } else if (c.dueDate && new Date(c.dueDate) < now) {
        overdueTasks++;
      }
    });

    const pendingTasks = totalTasks - completedTasks;

    // Monthly registration activity aggregation
    const registrationTrends = await User.aggregate([
      {
        $match: { createdAt: { $gte: thirtyDaysAgo } }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    return res.status(200).json({
      success: true,
      metrics: {
        users: {
          total: totalUsers,
          active: activeUsers,
          suspended: suspendedUsers,
          newLast30Days: newRegistrations
        },
        workspaces: {
          total: totalWorkspaces,
          active: activeWorkspaces
        },
        boards: {
          total: totalBoards
        },
        tasks: {
          total: totalTasks,
          completed: completedTasks,
          pending: pendingTasks,
          overdue: overdueTasks,
          completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
        },
        priorityCounts,
        registrationTrends: registrationTrends.map((t) => ({ date: t._id, count: t.count }))
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 15, query, role, status } = req.query;
    const filter = {};

    if (query && query.trim()) {
      const q = query.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { username: { $regex: q, $options: 'i' } }
      ];
    }

    if (role && ['SUPER_ADMIN', 'MEMBER'].includes(role)) {
      filter.systemRole = role;
    }

    if (status && ['active', 'suspended', 'deleted'].includes(status)) {
      filter.status = status;
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    const targetUserId = req.params.id;

    if (!['active', 'suspended', 'deleted'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    if (targetUserId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot modify your own administrator account status' });
    }

    const updates = { status };
    if (status === 'suspended') {
      updates.suspendedAt = new Date();
      updates.suspendedReason = reason || 'Suspended by Super Administrator';
    } else if (status === 'active') {
      updates.suspendedAt = null;
      updates.suspendedReason = '';
      updates.deletedAt = null;
    } else if (status === 'deleted') {
      updates.deletedAt = new Date();
    }

    const user = await User.findByIdAndUpdate(targetUserId, updates, { new: true }).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await createAuditLog({
      actorId: req.user._id,
      action: `USER_STATUS_${status.toUpperCase()}`,
      targetType: 'User',
      targetId: user._id,
      description: `Super Admin ${req.user.name} changed status of ${user.name} (${user.email}) to ${status}`,
      metadata: { reason },
      req
    });

    return res.status(200).json({
      success: true,
      message: `User status changed to ${status}`,
      user
    });
  } catch (error) {
    next(error);
  }
};

export const revokeUserSessions = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;
    const user = await User.findById(targetUserId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.sessionVersion = (user.sessionVersion || 1) + 1;
    await user.save();

    await createAuditLog({
      actorId: req.user._id,
      action: 'USER_SESSIONS_REVOKED',
      targetType: 'User',
      targetId: user._id,
      description: `Super Admin ${req.user.name} invalidated all active sessions for ${user.name}`,
      req
    });

    return res.status(200).json({
      success: true,
      message: `Active sessions revoked for ${user.name}`
    });
  } catch (error) {
    next(error);
  }
};

export const triggerUserPasswordReset = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;
    const user = await User.findById(targetUserId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await PasswordReset.deleteMany({ user: user._id });
    await PasswordReset.create({
      user: user._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000)
    });

    await createAuditLog({
      actorId: req.user._id,
      action: 'ADMIN_TRIGGERED_PASSWORD_RESET',
      targetType: 'User',
      targetId: user._id,
      description: `Super Admin ${req.user.name} generated an emergency password reset token for ${user.email}`,
      req
    });

    return res.status(200).json({
      success: true,
      message: `Password reset dispatched for ${user.email}`,
      resetToken: rawToken
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { systemRole } = req.body;
    const targetUserId = req.params.id;

    if (!['SUPER_ADMIN', 'MEMBER'].includes(systemRole)) {
      return res.status(400).json({ success: false, message: 'Invalid platform role' });
    }

    if (targetUserId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot modify your own administrator role' });
    }

    const user = await User.findByIdAndUpdate(
      targetUserId,
      { systemRole },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await createAuditLog({
      actorId: req.user._id,
      action: 'USER_ROLE_CHANGED',
      targetType: 'User',
      targetId: user._id,
      description: `Super Admin ${req.user.name} changed platform role of ${user.name} to ${systemRole}`,
      req
    });

    return res.status(200).json({
      success: true,
      message: `User platform role updated to ${systemRole}`,
      user
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminWorkspaces = async (req, res, next) => {
  try {
    const { page = 1, limit = 15, query } = req.query;
    const filter = {};

    if (query && query.trim()) {
      filter.name = { $regex: query.trim(), $options: 'i' };
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [workspaces, total] = await Promise.all([
      Workspace.find(filter)
        .populate('owner', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Workspace.countDocuments(filter)
    ]);

    // Attach board counts and card counts
    const workspaceIds = workspaces.map((w) => w._id);
    const boards = await Board.find({ workspace: { $in: workspaceIds } });
    const boardMap = {};
    boards.forEach((b) => {
      const wsId = b.workspace.toString();
      boardMap[wsId] = (boardMap[wsId] || 0) + 1;
    });

    const enriched = workspaces.map((w) => {
      const obj = w.toObject();
      obj.boardCount = boardMap[w._id.toString()] || 0;
      obj.memberCount = w.members?.length || 1;
      return obj;
    });

    return res.status(200).json({
      success: true,
      workspaces: enriched,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateWorkspaceStatus = async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    const workspaceId = req.params.id;

    if (!['active', 'suspended', 'archived'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid workspace status' });
    }

    const updates = { status };
    if (status === 'suspended') {
      updates.suspendedAt = new Date();
      updates.suspendedReason = reason || 'Suspended by Super Administrator';
    } else if (status === 'active') {
      updates.suspendedAt = null;
      updates.suspendedReason = '';
    }

    const workspace = await Workspace.findByIdAndUpdate(workspaceId, updates, { new: true });
    if (!workspace) {
      return res.status(404).json({ success: false, message: 'Workspace not found' });
    }

    await createAuditLog({
      actorId: req.user._id,
      action: `WORKSPACE_STATUS_${status.toUpperCase()}`,
      targetType: 'Workspace',
      targetId: workspace._id,
      description: `Super Admin ${req.user.name} changed status of workspace "${workspace.name}" to ${status}`,
      metadata: { reason },
      req
    });

    return res.status(200).json({
      success: true,
      message: `Workspace status updated to ${status}`,
      workspace
    });
  } catch (error) {
    next(error);
  }
};

export const transferWorkspaceOwnership = async (req, res, next) => {
  try {
    const { newOwnerId } = req.body;
    const workspaceId = req.params.id;

    if (!newOwnerId) {
      return res.status(400).json({ success: false, message: 'New owner user ID required' });
    }

    const [workspace, newOwner] = await Promise.all([
      Workspace.findById(workspaceId),
      User.findById(newOwnerId)
    ]);

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (!newOwner) return res.status(404).json({ success: false, message: 'Target user not found' });

    const previousOwnerId = workspace.owner;
    workspace.owner = newOwner._id;

    // Ensure new owner is in members with admin role
    const existingIndex = workspace.members.findIndex(
      (m) => m.user.toString() === newOwner._id.toString()
    );
    if (existingIndex > -1) {
      workspace.members[existingIndex].role = 'admin';
    } else {
      workspace.members.push({ user: newOwner._id, role: 'admin' });
    }

    await workspace.save();

    await createAuditLog({
      actorId: req.user._id,
      action: 'WORKSPACE_OWNERSHIP_TRANSFERRED',
      targetType: 'Workspace',
      targetId: workspace._id,
      description: `Super Admin ${req.user.name} transferred ownership of "${workspace.name}" to ${newOwner.name} (${newOwner.email})`,
      metadata: { previousOwnerId, newOwnerId },
      req
    });

    return res.status(200).json({
      success: true,
      message: `Ownership of "${workspace.name}" transferred to ${newOwner.name}`
    });
  } catch (error) {
    next(error);
  }
};

export const getBoardsMonitoring = async (req, res, next) => {
  try {
    const { page = 1, limit = 15, query } = req.query;
    const filter = {};

    if (query && query.trim()) {
      filter.name = { $regex: query.trim(), $options: 'i' };
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [boards, total] = await Promise.all([
      Board.find(filter)
        .populate('workspace', 'name owner status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Board.countDocuments(filter)
    ]);

    const boardIds = boards.map((b) => b._id);
    const cards = await Card.find({ board: { $in: boardIds } });
    const cardMap = {};
    cards.forEach((c) => {
      const bId = c.board.toString();
      cardMap[bId] = (cardMap[bId] || 0) + 1;
    });

    const enriched = boards.map((b) => {
      const obj = b.toObject();
      obj.taskCount = cardMap[b._id.toString()] || 0;
      return obj;
    });

    return res.status(200).json({
      success: true,
      boards: enriched,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 25, action } = req.query;
    const filter = {};
    if (action) filter.action = action;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('actor', 'name email avatar systemRole')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      AuditLog.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      logs,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find()
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      announcements
    });
  } catch (error) {
    next(error);
  }
};

export const createAnnouncement = async (req, res, next) => {
  try {
    const { title, message, targetAudience = 'ALL', priority = 'MEDIUM', expiresAt } = req.body;
    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required' });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      message: message.trim(),
      targetAudience,
      priority,
      expiresAt: expiresAt || null,
      createdBy: req.user._id
    });

    await createAuditLog({
      actorId: req.user._id,
      action: 'ANNOUNCEMENT_CREATED',
      targetType: 'Announcement',
      targetId: announcement._id,
      description: `Super Admin created platform announcement: "${announcement.title}"`,
      req
    });

    return res.status(201).json({
      success: true,
      message: 'Announcement broadcast created',
      announcement
    });
  } catch (error) {
    next(error);
  }
};

export const toggleAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found' });
    }

    announcement.active = !announcement.active;
    await announcement.save();

    return res.status(200).json({
      success: true,
      message: `Announcement ${announcement.active ? 'activated' : 'deactivated'}`,
      announcement
    });
  } catch (error) {
    next(error);
  }
};
