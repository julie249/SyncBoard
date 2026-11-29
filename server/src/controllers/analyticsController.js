import { Board } from '../models/Board.js';
import { List } from '../models/List.js';
import { Card } from '../models/Card.js';
import { Workspace } from '../models/Workspace.js';

const DONE_LIST_REGEX = /^(done|completed|finished|closed)$/i;

export const getWorkspaceOverview = async (req, res, next) => {
  try {
    const workspaceId = req.params.workspaceId;
    const boards = await Board.find({ workspace: workspaceId }).select('_id name');
    const boardIds = boards.map((b) => b._id);

    const [lists, cards] = await Promise.all([
      List.find({ board: { $in: boardIds } }).select('_id name board'),
      Card.find({ board: { $in: boardIds }, archived: false })
        .populate('list', 'name')
        .populate('assignedTo', 'name email')
    ]);

    const doneListIds = new Set(
      lists.filter((l) => DONE_LIST_REGEX.test(l.name.trim())).map((l) => l._id.toString())
    );

    const now = new Date();
    let completedTasks = 0;
    let overdueTasks = 0;
    let totalLoggedHours = 0;
    let totalEstimatedHours = 0;

    const priorityMap = { Low: 0, Medium: 0, High: 0, Urgent: 0 };

    cards.forEach((c) => {
      const listId = c.list?._id?.toString() || c.list?.toString();
      const isDone = doneListIds.has(listId);
      if (isDone) completedTasks += 1;
      if (!isDone && c.dueDate && new Date(c.dueDate) < now) overdueTasks += 1;

      if (priorityMap[c.priority] !== undefined) {
        priorityMap[c.priority] += 1;
      }

      totalLoggedHours += c.timeTracking?.loggedHours || 0;
      totalEstimatedHours += c.timeTracking?.estimatedHours || 0;
    });

    const priorityBreakdown = Object.entries(priorityMap).map(([priority, count]) => ({
      priority,
      count
    }));

    // 14-day creation vs completion trend
    const trend = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayKey = d.toISOString().split('T')[0];
      const createdCount = cards.filter(
        (c) => new Date(c.createdAt).toISOString().split('T')[0] === dayKey
      ).length;
      const completedCount = cards.filter(
        (c) =>
          doneListIds.has(c.list?._id?.toString() || c.list?.toString()) &&
          new Date(c.updatedAt).toISOString().split('T')[0] === dayKey
      ).length;

      trend.push({
        date: dayKey.slice(5),
        created: createdCount,
        completed: completedCount
      });
    }

    const totalTasks = cards.length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return res.status(200).json({
      success: true,
      overview: {
        totalBoards: boards.length,
        totalTasks,
        completedTasks,
        overdueTasks,
        completionRate,
        totalLoggedHours: Number(totalLoggedHours.toFixed(2)),
        totalEstimatedHours: Number(totalEstimatedHours.toFixed(2)),
        priorityBreakdown,
        trend
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getWorkspaceMembersAnalytics = async (req, res, next) => {
  try {
    const workspaceId = req.params.workspaceId;
    const workspace = await Workspace.findById(workspaceId).populate('members.user', 'name email avatar');
    const boards = await Board.find({ workspace: workspaceId }).select('_id');
    const boardIds = boards.map((b) => b._id);

    const [lists, cards] = await Promise.all([
      List.find({ board: { $in: boardIds } }).select('_id name'),
      Card.find({ board: { $in: boardIds }, archived: false })
    ]);

    const doneListIds = new Set(
      lists.filter((l) => DONE_LIST_REGEX.test(l.name.trim())).map((l) => l._id.toString())
    );

    const memberStats = {};
    (workspace?.members || []).forEach((m) => {
      if (m.user) {
        memberStats[m.user._id.toString()] = {
          userId: m.user._id,
          name: m.user.name,
          email: m.user.email,
          assigned: 0,
          completed: 0,
          loggedHours: 0
        };
      }
    });

    cards.forEach((c) => {
      const isDone = doneListIds.has(c.list?.toString());
      (c.assignedTo || []).forEach((uid) => {
        const key = uid.toString();
        if (memberStats[key]) {
          memberStats[key].assigned += 1;
          if (isDone) memberStats[key].completed += 1;
        }
      });

      (c.timeTracking?.logs || []).forEach((log) => {
        const key = log.user?.toString();
        if (memberStats[key]) {
          memberStats[key].loggedHours = Number(
            (memberStats[key].loggedHours + (log.hours || 0)).toFixed(2)
          );
        }
      });
    });

    return res.status(200).json({
      success: true,
      members: Object.values(memberStats)
    });
  } catch (error) {
    next(error);
  }
};

export const exportWorkspaceCSV = async (req, res, next) => {
  try {
    const workspaceId = req.params.workspaceId;
    const boards = await Board.find({ workspace: workspaceId }).select('_id name');
    const boardIds = boards.map((b) => b._id);

    const cards = await Card.find({ board: { $in: boardIds }, archived: false })
      .populate('board', 'name')
      .populate('list', 'name')
      .populate('assignedTo', 'name');

    const escapeCsv = (val) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = ['Title', 'Board', 'List', 'Priority', 'Due Date', 'Logged Hours', 'Assignees'];
    const rows = cards.map((c) => [
      escapeCsv(c.title),
      escapeCsv(c.board?.name || ''),
      escapeCsv(c.list?.name || ''),
      escapeCsv(c.priority),
      escapeCsv(c.dueDate ? new Date(c.dueDate).toISOString().split('T')[0] : ''),
      escapeCsv(c.timeTracking?.loggedHours || 0),
      escapeCsv((c.assignedTo || []).map((u) => u.name).join('; '))
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="syncboard-tasks.csv"');
    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
