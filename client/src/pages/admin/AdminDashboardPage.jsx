import React, { useState, useEffect } from 'react';
import {
  Users,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  ArrowUpRight,
  Activity,
  Trello,
  Megaphone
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
import api from '../../api/axios';
import toast from 'react-hot-toast';

export const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/metrics');
      if (res.data.success) {
        setData(res.data.metrics);
      }
    } catch (err) {
      console.error('Failed to fetch admin metrics:', err);
      toast.error('Failed to load system metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 rounded-2xl bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const priorityChartData = [
    { name: 'Low', count: data?.priorityCounts?.Low || 0, fill: '#94a3b8' },
    { name: 'Medium', count: data?.priorityCounts?.Medium || 0, fill: '#3b82f6' },
    { name: 'High', count: data?.priorityCounts?.High || 0, fill: '#f59e0b' },
    { name: 'Urgent', count: data?.priorityCounts?.Urgent || 0, fill: '#ef4444' }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h1 className="text-xl font-bold text-white">Platform System Administration</h1>
          </div>
          <p className="text-xs text-slate-400">
            Real-time multi-tenant platform health, resource utilization, and user governance.
          </p>
        </div>
        <button
          onClick={fetchMetrics}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors shrink-0"
        >
          Refresh Telemetry
        </button>
      </div>

      {/* Top 4 Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Registered Users</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-3xl font-extrabold text-white">{data?.users?.total || 0}</p>
            <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
              +{data?.users?.newLast30Days || 0} this month
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Active: <strong className="text-slate-200">{data?.users?.active || 0}</strong> • Suspended: <strong className="text-rose-400">{data?.users?.suspended || 0}</strong>
          </p>
        </div>

        {/* Total Workspaces */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Workspaces</span>
            <Layers className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-3xl font-extrabold text-white">{data?.workspaces?.total || 0}</p>
            <span className="text-[11px] font-semibold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">
              {data?.workspaces?.active || 0} active
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Boards running: <strong className="text-slate-200">{data?.boards?.total || 0}</strong>
          </p>
        </div>

        {/* Total Tasks */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Total Task Cards</span>
            <Trello className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-3xl font-extrabold text-white">{data?.tasks?.total || 0}</p>
            <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
              {data?.tasks?.completionRate || 0}% velocity
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Completed: <strong className="text-emerald-400">{data?.tasks?.completed || 0}</strong> • Pending: <strong className="text-slate-200">{data?.tasks?.pending || 0}</strong>
          </p>
        </div>

        {/* Overdue Incidents */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Overdue Tasks</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="text-3xl font-extrabold text-white">{data?.tasks?.overdue || 0}</p>
            <span className="text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md">
              Requires attention
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Across all workspace boards
          </p>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Registration Trends */}
        <div className="p-6 rounded-3xl bg-slate-950 border border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">30-Day Registration Velocity</h3>
              <p className="text-xs text-slate-400">New user sign-ups per day</p>
            </div>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>

          <div className="h-64 w-full">
            {data?.registrationTrends?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.registrationTrends}>
                  <defs>
                    <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" textAnchor="end" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '11px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#regGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No new signups in the last 30 days.
              </div>
            )}
          </div>
        </div>

        {/* Global Task Priorities */}
        <div className="p-6 rounded-3xl bg-slate-950 border border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Tasks by Priority</h3>
              <p className="text-xs text-slate-400">Platform-wide distribution</p>
            </div>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '11px'
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
