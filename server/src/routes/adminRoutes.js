import express from 'express';
import {
  getPlatformMetrics,
  getAdminUsers,
  updateUserStatus,
  revokeUserSessions,
  triggerUserPasswordReset,
  updateUserRole,
  getAdminWorkspaces,
  updateWorkspaceStatus,
  transferWorkspaceOwnership,
  getBoardsMonitoring,
  getAuditLogs,
  getAnnouncements,
  createAnnouncement,
  toggleAnnouncement
} from '../controllers/adminController.js';
import { protect, requireSuperAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Enforce authentication & Super Admin role across all admin endpoints
router.use(protect, requireSuperAdmin);

// Platform Metrics
router.get('/metrics', getPlatformMetrics);

// User Management
router.get('/users', getAdminUsers);
router.put('/users/:id/status', updateUserStatus);
router.post('/users/:id/revoke-sessions', revokeUserSessions);
router.post('/users/:id/trigger-reset', triggerUserPasswordReset);
router.put('/users/:id/role', updateUserRole);

// Workspace Management
router.get('/workspaces', getAdminWorkspaces);
router.put('/workspaces/:id/status', updateWorkspaceStatus);
router.put('/workspaces/:id/transfer-owner', transferWorkspaceOwnership);

// Board & Task Monitoring
router.get('/boards', getBoardsMonitoring);

// Audit Logs
router.get('/audit-logs', getAuditLogs);

// Platform Announcements
router.get('/announcements', getAnnouncements);
router.post('/announcements', createAnnouncement);
router.put('/announcements/:id/toggle', toggleAnnouncement);

export default router;
