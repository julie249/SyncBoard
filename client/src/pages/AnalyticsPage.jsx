import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import api from '../api/axios';
import { Button } from '../components/common/Button';
import toast from 'react-hot-toast';

export const AnalyticsPage = () => {
  const { currentWorkspace } = useWorkspace();
  const [overview, setOverview] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!currentWorkspace?._id) return;
      try {
        setLoading(true);
        const [ovRes, memRes] = await Promise.all([
          api.get(`/analytics/workspace/${currentWorkspace._id}/overview`),
          api.get(`/analytics/workspace/${currentWorkspace._id}/members`)
        ]);
        if (ovRes.data.success) setOverview(ovRes.data.overview);
        if (memRes.data.success) setMembers(memRes.data.members);
      } catch (err) {
        toast.error('Failed to load workspace analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [currentWorkspace?._id]);

  const handleExportCSV = async () => {
    if (!currentWorkspace?._id) return;
    try {
      setExporting(true);
      const res = await api.get(`/analytics/workspace/${currentWorkspace._id}/export`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${currentWorkspace.name.replace(/\s+/g, '_')}_tasks.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch (err) {
      toast.error('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  if (!currentWorkspace) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Select a workspace to view analytics.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-indigo-500" />
            Workspace Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Team velocity, workload distribution, and time tracking for{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {currentWorkspace.name}
            </span>
            .
          </p>
        </div>

        <Button
          icon={Download}
          variant="secondary"
          onClick={handleExportCSV}
          isLoading={exporting}
        >
          Export CSV
        </Button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading analytics...</div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Total Tasks</span>
                <Layers className="w-4 h-4 text-indigo-500" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {overview?.totalTasks ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Across {overview?.totalBoards ?? 0} boards
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Completion Rate</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {overview?.completionRate ?? 0}%
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {overview?.completedTasks ?? 0} tasks completed
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Overdue Tasks</span>
                <AlertTriangle className="w-4 h-4 text-rose-500" />
              </div>
              <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-2">
                {overview?.overdueTasks ?? 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Past due date</p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Time Logged</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {overview?.totalLoggedHours ?? 0}h
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                of {overview?.totalEstimatedHours ?? 0}h estimated
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                14-Day Task Activity Trend
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={overview?.trend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="created"
                      name="Created"
                      stroke="#6366F1"
                      fill="#6366F1"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      name="Completed"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                Member Workload (Assigned vs Completed)
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={members}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="assigned" name="Assigned" fill="#6366F1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
