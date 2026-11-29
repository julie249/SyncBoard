import React, { useState, useEffect } from 'react';
import {
  Layers,
  Search,
  Users,
  Trello,
  ShieldAlert,
  Ban,
  CheckCircle,
  UserCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import api from '../../api/axios';
import { Modal } from '../../components/common/Modal';
import toast from 'react-hot-toast';

export const AdminWorkspacesPage = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });

  const [selectedWs, setSelectedWs] = useState(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page, limit: 15 });
      if (search) params.append('query', search);

      const res = await api.get(`/admin/workspaces?${params.toString()}`);
      if (res.data.success) {
        setWorkspaces(res.data.workspaces);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      toast.error('Failed to load workspaces');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, [page]);

  const handleStatusToggle = async (ws) => {
    const nextStatus = ws.status === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await api.put(`/admin/workspaces/${ws._id}/status`, { status: nextStatus });
      if (res.data.success) {
        toast.success(res.data.message);
        fetchWorkspaces();
      }
    } catch (err) {
      toast.error('Failed to update workspace status');
    }
  };

  const handleTransferOwnership = async (e) => {
    e.preventDefault();
    if (!newOwnerId) return;

    try {
      const res = await api.put(`/admin/workspaces/${selectedWs._id}/transfer-owner`, {
        newOwnerId
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setTransferModalOpen(false);
        setSelectedWs(null);
        fetchWorkspaces();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transfer failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            Workspace Governance
          </h1>
          <p className="text-xs text-slate-400">
            Monitor and govern all multi-tenant workspaces, boards, and team ownerships.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            fetchWorkspaces();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workspace names..."
              className="pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:ring-2 focus:ring-emerald-500 outline-none w-64"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            Search
          </button>
        </form>
      </div>

      {/* Workspaces Table */}
      <div className="bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4 font-semibold">Workspace</th>
                <th className="py-3.5 px-4 font-semibold">Owner</th>
                <th className="py-3.5 px-4 font-semibold">Boards</th>
                <th className="py-3.5 px-4 font-semibold">Members</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">
                    Loading workspaces...
                  </td>
                </tr>
              ) : workspaces.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">
                    No workspaces found.
                  </td>
                </tr>
              ) : (
                workspaces.map((ws) => (
                  <tr key={ws._id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-200">{ws.name}</p>
                      {ws.description && (
                        <p className="text-[11px] text-slate-400 truncate max-w-xs">{ws.description}</p>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <p className="text-slate-300 font-medium">{ws.owner?.name || 'Unknown'}</p>
                      <p className="text-[10px] text-slate-500">{ws.owner?.email}</p>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-300">
                        <Trello className="w-3.5 h-3.5 text-blue-400" />
                        {ws.boardCount || 0}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-300">
                        <Users className="w-3.5 h-3.5 text-indigo-400" />
                        {ws.memberCount || 1}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          ws.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {ws.status || 'active'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Transfer Ownership */}
                        <button
                          onClick={() => {
                            setSelectedWs(ws);
                            setTransferModalOpen(true);
                          }}
                          title="Transfer Ownership"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-900 transition-colors"
                        >
                          <UserCheck className="w-4 h-4" />
                        </button>

                        {/* Suspend / Restore */}
                        <button
                          onClick={() => handleStatusToggle(ws)}
                          title={ws.status === 'suspended' ? 'Restore Workspace' : 'Suspend Workspace'}
                          className={`p-1.5 rounded-lg hover:bg-slate-900 transition-colors ${
                            ws.status === 'suspended'
                              ? 'text-emerald-400 hover:text-emerald-300'
                              : 'text-slate-400 hover:text-rose-400'
                          }`}
                        >
                          {ws.status === 'suspended' ? (
                            <CheckCircle className="w-4 h-4" />
                          ) : (
                            <Ban className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing page {pagination.page} of {pagination.pages}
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

      {/* Transfer Ownership Modal */}
      {transferModalOpen && selectedWs && (
        <Modal
          isOpen={true}
          onClose={() => {
            setTransferModalOpen(false);
            setSelectedWs(null);
          }}
          title={`Transfer Ownership: ${selectedWs.name}`}
        >
          <form onSubmit={handleTransferOwnership} className="space-y-4 text-xs">
            <p className="text-slate-400">
              Current Owner: <strong className="text-white">{selectedWs.owner?.name}</strong> ({selectedWs.owner?.email})
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Select New Owner (From Workspace Members)
              </label>
              <select
                required
                value={newOwnerId}
                onChange={(e) => setNewOwnerId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white outline-none"
              >
                <option value="">Choose a team member...</option>
                {selectedWs.members?.map((m) => {
                  const u = m.user;
                  if (!u || u._id === selectedWs.owner?._id) return null;
                  return (
                    <option key={u._id || m.user} value={u._id || m.user}>
                      {u.name ? `${u.name} (${u.email})` : `User ID: ${u._id || m.user}`}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
              >
                Transfer Ownership
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
