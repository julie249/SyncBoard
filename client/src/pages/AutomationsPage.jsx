import React, { useState, useEffect } from 'react';
import {
  Zap,
  Plus,
  Trash2,
  Power,
  Play,
  Activity
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import api from '../api/axios';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import toast from 'react-hot-toast';

export const AutomationsPage = () => {
  const { currentWorkspace } = useWorkspace();
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    trigger: 'TASK_CREATED',
    conditionField: '',
    conditionOperator: 'equals',
    conditionValue: '',
    actionType: 'SEND_NOTIFICATION',
    actionValue: ''
  });

  const fetchRules = async () => {
    if (!currentWorkspace?._id) return;
    try {
      setLoading(true);
      const res = await api.get(`/automations/workspace/${currentWorkspace._id}`);
      if (res.data.success) {
        setRules(res.data.rules);
      }
    } catch (err) {
      toast.error('Failed to load automation rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, [currentWorkspace?._id]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Rule name is required');

    const conditions =
      form.conditionField && form.conditionOperator
        ? [
            {
              field: form.conditionField,
              operator: form.conditionOperator,
              value: form.conditionValue
            }
          ]
        : [];

    let params = {};
    if (form.actionType === 'CHANGE_PRIORITY') {
      params = { priority: form.actionValue || 'High' };
    } else if (form.actionType === 'ADD_LABEL') {
      params = { name: form.actionValue || 'Automated', color: '#6366F1' };
    } else if (form.actionType === 'SEND_NOTIFICATION') {
      params = { message: form.actionValue || '' };
    } else if (form.actionType === 'LOG_ACTIVITY') {
      params = { description: form.actionValue || '' };
    }

    try {
      setSubmitting(true);
      const res = await api.post(`/automations/workspace/${currentWorkspace._id}`, {
        name: form.name.trim(),
        description: form.description.trim(),
        trigger: form.trigger,
        conditions,
        actions: [{ type: form.actionType, params }]
      });
      if (res.data.success) {
        toast.success('Automation rule created');
        setRules((prev) => [res.data.rule, ...prev]);
        setIsModalOpen(false);
        setForm({
          name: '',
          description: '',
          trigger: 'TASK_CREATED',
          conditionField: '',
          conditionOperator: 'equals',
          conditionValue: '',
          actionType: 'SEND_NOTIFICATION',
          actionValue: ''
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create rule');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (rule) => {
    try {
      const res = await api.put(`/automations/${rule._id}`, {
        enabled: !rule.enabled
      });
      if (res.data.success) {
        setRules((prev) => prev.map((r) => (r._id === rule._id ? res.data.rule : r)));
        toast.success(`Rule ${!rule.enabled ? 'enabled' : 'paused'}`);
      }
    } catch (err) {
      toast.error('Failed to update rule');
    }
  };

  const handleDelete = async (ruleId) => {
    try {
      const res = await api.delete(`/automations/${ruleId}`);
      if (res.data.success) {
        setRules((prev) => prev.filter((r) => r._id !== ruleId));
        toast.success('Rule deleted');
      }
    } catch (err) {
      toast.error('Failed to delete rule');
    }
  };

  if (!currentWorkspace) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Select or create a workspace to manage workflow automations.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-indigo-500" />
            Workflow Automations
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Automate repetitive task updates, notifications, and priority changes in{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {currentWorkspace.name}
            </span>
            .
          </p>
        </div>

        <Button icon={Plus} onClick={() => setIsModalOpen(true)}>
          New Automation
        </Button>
      </div>

      {/* Rules List */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading automations...</div>
      ) : rules.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            No automation rules yet
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create your first trigger-action rule to automatically notify team members or update task properties when cards change.
          </p>
          <Button size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
            Create First Rule
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => (
            <div
              key={rule._id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all ${
                rule.enabled
                  ? 'border-slate-200 dark:border-slate-800 shadow-sm'
                  : 'border-slate-200/60 dark:border-slate-800/50 opacity-70'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {rule.name}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rule.enabled
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {rule.enabled ? 'ACTIVE' : 'PAUSED'}
                      </span>
                    </div>
                    {rule.description && (
                      <p className="text-xs text-slate-500 mt-1">{rule.description}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold">
                    <Play className="w-3 h-3" />
                    When: {rule.trigger}
                  </span>
                  {rule.actions?.map((act, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold"
                    >
                      Then: {act.type}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Activity className="w-3.5 h-3.5 text-indigo-500" />
                  Ran {rule.executionCount || 0} times
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggle(rule)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                  >
                    <Power className="w-3.5 h-3.5" />
                    {rule.enabled ? 'Pause' : 'Enable'}
                  </button>
                  <button
                    onClick={() => handleDelete(rule._id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    title="Delete rule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Automation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Automation Rule"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Rule Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Notify on Urgent Tasks"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What does this rule do?"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Trigger Event
            </label>
            <select
              value={form.trigger}
              onChange={(e) => setForm({ ...form, trigger: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="TASK_CREATED">When a task is created</option>
              <option value="TASK_ASSIGNED">When a task is assigned</option>
              <option value="CARD_MOVED">When a task is moved to another list</option>
              <option value="PRIORITY_CHANGED">When task priority changes</option>
            </select>
          </div>

          {/* Optional Condition */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Optional Condition
            </label>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={form.conditionField}
                onChange={(e) => setForm({ ...form, conditionField: e.target.value })}
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="">No condition</option>
                <option value="priority">Priority</option>
                <option value="dueDate">Due Date</option>
              </select>
              <select
                value={form.conditionOperator}
                onChange={(e) => setForm({ ...form, conditionOperator: e.target.value })}
                disabled={!form.conditionField}
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white disabled:opacity-50"
              >
                <option value="equals">Equals</option>
                <option value="not_equals">Not Equals</option>
                <option value="is_not_empty">Is Not Empty</option>
              </select>
              <input
                type="text"
                value={form.conditionValue}
                onChange={(e) => setForm({ ...form, conditionValue: e.target.value })}
                disabled={!form.conditionField || form.conditionOperator === 'is_not_empty'}
                placeholder="e.g. Urgent"
                className="px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white disabled:opacity-50"
              />
            </div>
          </div>

          {/* Action */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Action
              </label>
              <select
                value={form.actionType}
                onChange={(e) => setForm({ ...form, actionType: e.target.value, actionValue: '' })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="SEND_NOTIFICATION">Send Notification</option>
                <option value="CHANGE_PRIORITY">Change Priority</option>
                <option value="ADD_LABEL">Add Label</option>
                <option value="LOG_ACTIVITY">Log Activity</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Action Value
              </label>
              {form.actionType === 'CHANGE_PRIORITY' ? (
                <select
                  value={form.actionValue || 'High'}
                  onChange={(e) => setForm({ ...form, actionValue: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              ) : (
                <input
                  type="text"
                  value={form.actionValue}
                  onChange={(e) => setForm({ ...form, actionValue: e.target.value })}
                  placeholder={
                    form.actionType === 'ADD_LABEL'
                      ? 'Label name (e.g. Priority)'
                      : 'Custom message (optional)'
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Create Rule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
