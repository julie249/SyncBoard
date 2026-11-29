import { Workspace } from '../models/Workspace.js';
import { Board } from '../models/Board.js';
import { Card } from '../models/Card.js';
import { User } from '../models/User.js';

export const globalSearch = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.status(200).json({
        success: true,
        results: { cards: [], boards: [], members: [] }
      });
    }

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');

    // Scope search to workspaces the user belongs to
    const workspaceFilter =
      req.user.systemRole === 'SUPER_ADMIN'
        ? {}
        : {
            $or: [
              { owner: req.user._id },
              { 'members.user': req.user._id }
            ]
          };

    const userWorkspaces = await Workspace.find(workspaceFilter).select('_id members owner');
    const workspaceIds = userWorkspaces.map((w) => w._id);

    const memberIdSet = new Set();
    userWorkspaces.forEach((w) => {
      if (w.owner) memberIdSet.add(w.owner.toString());
      (w.members || []).forEach((m) => {
        if (m.user) memberIdSet.add(m.user.toString());
      });
    });

    const accessibleBoards = await Board.find({ workspace: { $in: workspaceIds } })
      .populate('workspace', 'name')
      .select('_id name description background workspace');

    const boardIds = accessibleBoards.map((b) => b._id);

    const [cards, members] = await Promise.all([
      Card.find({
        board: { $in: boardIds },
        archived: false,
        $or: [{ title: regex }, { description: regex }]
      })
        .populate('board', 'name')
        .populate('list', 'name')
        .select('title priority dueDate board list')
        .sort({ updatedAt: -1 })
        .limit(8),
      User.find({
        _id: { $in: Array.from(memberIdSet) },
        status: 'active',
        $or: [{ name: regex }, { email: regex }, { username: regex }]
      })
        .select('name email avatar title')
        .limit(5)
    ]);

    const boards = accessibleBoards
      .filter((b) => regex.test(b.name) || regex.test(b.description || ''))
      .slice(0, 5);

    return res.status(200).json({
      success: true,
      results: {
        cards,
        boards,
        members
      }
    });
  } catch (error) {
    next(error);
  }
};
