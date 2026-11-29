import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Filter,
  Shield,
  ShieldAlert,
  Ban,
  CheckCircle,
  Key,
  LogOut,
  Trash2,
  MoreVertical,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import api from '../../api/axios';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import toast from 'react-hot-toast';

export const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });

  // Action Modals State
  const [selectedUser, setSelectedUser] = useState(null);
  const [actionType, setActionType] = useState(null); // 'suspend' | 'activate' | 'delete' | 'role' | 'revoke' | 'reset'
  const [suspendReason, setSuspendReason] = useState('');
  const [resetTokenResult, setResetTokenResult] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page,
        limit: 15
      });
      if (search) params.append('query', search);
      if (roleFilter) params.append('role', roleFilter);
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/admin/users?${params.toString()}`);
      if (res.data.success) {
        setUsers(res.data.users);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      toast.error('Failed to load user directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const handleStatusChange = async (userId, newStatus, reason = '') => {
    try {
      const res = await api.put(`/admin/users/${userId}/status`, { status: newStatus, reason });
      if (res.data.success) {
        toast.success(res.data.message);
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setSelectedUser(null);
      setActionType(null);
      setSuspendReason('');
    }
  };

  const handleRevokeSessions = async (userId) => {
    try {
      const res = await api.post(`/admin/users/${userId}/revoke-sessions`);
      if (res.data.success) {
        toast.success(res.data.message);
      }
    } catch (err) {
      toast.error('Failed to revoke sessions');
    } finally {
      setSelectedUser(null);
      setActionType(null);
    }
  };

  const handleTriggerReset = async (userId) => {
    try {
      const res = await api.post(`/admin/users/${userId}/trigger-reset`);
      if (res.data.success) {
        toast.success('Reset link generated');
        setResetTokenResult(res.data.resetToken);
        setActionType('reset_result');
      }
    } catch (err) {
      toast.error('Failed to trigger reset');
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      const res = await api.put(`/admin/users/${userId}/role`, { systemRole: newRole });
      if (res.data.success) {
        toast.success(res.data.message);
        fetchUsers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    } finally {
      setSelectedUser(null);
      setActionType(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            User Governance & Directory
          </h1>
          <p className="text-xs text-slate-400">
            Search, inspect, and manage system accounts, privileges, and session states.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, username, email..."
              className="pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 outline-none w-64"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Filter Badges */}
      <div className="flex items-center gap-3 text-xs flex-wrap">
        <span className="text-slate-400 font-medium">Filter by:</span>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 outline-none"
        >
          <option value="">All Roles</option>
          <option value="SUPER_ADMIN">👑 Super Admins</option>
          <option value="MEMBER">Standard Members</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active Accounts</option>
          <option value="suspended">Suspended Accounts</option>
          <option value="deleted">Deactivated Accounts</option>
        </select>
      </div>

      {/* Table Container */}
      <div className="bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4 font-semibold">User</th>
                <th className="py-3.5 px-4 font-semibold">Role</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold">Registered</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500">
                    Loading registered user records...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500">
                    No users matching search filters found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar user={u} size="md" />
                        <div>
                          <p className="font-semibold text-slate-200">{u.name}</p>
                          <p className="text-[11px] text-slate-400">{u.email}</p>
                          {u.username && (
                            <p className="text-[10px] text-indigo-400">@{u.username}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {u.systemRole === 'SUPER_ADMIN' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-amber-950">
                          👑 Super Admin
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-300">
                          Member
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          u.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : u.status === 'suspended'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Status Toggle */}
                        {u.status === 'active' ? (
                          <button
                            onClick={() => {
                              setSelectedUser(u);
                              setActionType('suspend');
                            }}
                            title="Suspend Account"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-900 transition-colors"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(u._id, 'active')}
                            title="Reactivate Account"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-900 transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Revoke Sessions */}
                        <button
                          onClick={() => {
                            setSelectedUser(u);
                            setActionType('revoke');
                          }}
                          title="Revoke Active Sessions"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-900 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                        </button>

                        {/* Password Reset Trigger */}
                        <button
                          onClick={() => handleTriggerReset(u._id)}
                          title="Generate Password Reset Link"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-900 transition-colors"
                        >
                          <Key className="w-4 h-4" />
                        </button>

                        {/* Role Change */}
                        {u.systemRole === 'MEMBER' ? (
                          <button
                            onClick={() => handleRoleChange(u._id, 'SUPER_ADMIN')}
                            title="Promote to Super Admin"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-900 transition-colors"
                          >
                            <Shield className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleRoleChange(u._id, 'MEMBER')}
                            title="Demote to Member"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors"
                          >
                            <Users className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing page {pagination.page} of {pagination.pages} ({pagination.total} total accounts)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-900 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-900 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Suspend Account Modal */}
      {actionType === 'suspend' && selectedUser && (
        <Modal
          isOpen={true}
          onClose={() => {
            setActionType(null);
            setSelectedUser(null);
          }}
          title={`Suspend Account: ${selectedUser.name}`}
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-400">
              Suspended users will immediately be blocked from logging in and accessing any workspace APIs.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Suspension Reason (Logged to Audit Trail)
              </label>
              <input
                type="text"
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="e.g. Terms violation or organizational request"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActionType(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => handleStatusChange(selectedUser._id, 'suspended', suspendReason)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold"
              >
                Confirm Suspension
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Revoke Sessions Modal */}
      {actionType === 'revoke' && selectedUser && (
        <ConfirmModal
          isOpen={true}
          onClose={() => setActionType(null)}
          onConfirm={() => handleRevokeSessions(selectedUser._id)}
          title="Revoke Active Sessions"
          message={`Are you sure you want to invalidate all active JWT sessions for ${selectedUser.name}? They will be forced to re-authenticate on all devices.`}
          confirmText="Revoke Sessions"
          confirmVariant="warning"
        />
      )}

      {/* Reset Token Result Modal */}
      {actionType === 'reset_result' && (
        <Modal
          isOpen={true}
          onClose={() => setActionType(null)}
          title="Emergency Password Reset Dispatched"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-300">
              A secure password reset token has been registered in MongoDB.
            </p>
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl font-mono text-[11px] text-amber-300 break-all select-all">
              {resetTokenResult}
            </div>
            <p className="text-slate-500 text-[11px]">
              Reset endpoint: <code>/reset-password</code> with this token parameter.
            </p>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setActionType(null)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
