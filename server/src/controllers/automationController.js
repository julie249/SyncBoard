import { AutomationRule } from '../models/AutomationRule.js';
import { Workspace } from '../models/Workspace.js';

export const getWorkspaceAutomations = async (req, res, next) => {
  try {
    const rules = await AutomationRule.find({ workspace: req.params.workspaceId })
      .populate('createdBy', 'name email avatar')
      .populate('board', 'name')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      rules
    });
  } catch (error) {
    next(error);
  }
};

export const createAutomationRule = async (req, res, next) => {
  try {
    const { name, description, trigger, conditions = [], actions = [], board = null } = req.body;
    const workspaceId = req.params.workspaceId;

    if (!name || !name.trim() || !trigger) {
      return res.status(400).json({
        success: false,
        message: 'Rule name and trigger are required'
      });
    }

    if (!Array.isArray(actions) || actions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one automation action is required'
      });
    }

    const rule = await AutomationRule.create({
      workspace: workspaceId,
      board: board || null,
      name: name.trim(),
      description: description ? description.trim() : '',
      trigger,
      conditions,
      actions,
      enabled: true,
      createdBy: req.user._id
    });

    const populated = await AutomationRule.findById(rule._id)
      .populate('createdBy', 'name email avatar')
      .populate('board', 'name');

    return res.status(201).json({
      success: true,
      message: 'Automation rule created',
      rule: populated
    });
  } catch (error) {
    next(error);
  }
};

export const updateAutomationRule = async (req, res, next) => {
  try {
    const rule = await AutomationRule.findById(req.params.ruleId);
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Automation rule not found' });
    }

    const workspace = await Workspace.findById(rule.workspace);
    const isMember =
      workspace &&
      (workspace.owner.toString() === req.user._id.toString() ||
        workspace.members.some((m) => m.user.toString() === req.user._id.toString()));

    if (!isMember && req.user.systemRole !== 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { name, description, trigger, conditions, actions, enabled } = req.body;
    if (name !== undefined) rule.name = name.trim();
    if (description !== undefined) rule.description = description.trim();
    if (trigger !== undefined) rule.trigger = trigger;
    if (conditions !== undefined) rule.conditions = conditions;
    if (actions !== undefined) rule.actions = actions;
    if (enabled !== undefined) rule.enabled = Boolean(enabled);

    await rule.save();

    const populated = await AutomationRule.findById(rule._id)
      .populate('createdBy', 'name email avatar')
      .populate('board', 'name');

    return res.status(200).json({
      success: true,
      message: 'Automation rule updated',
      rule: populated
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAutomationRule = async (req, res, next) => {
  try {
    const rule = await AutomationRule.findById(req.params.ruleId);
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Automation rule not found' });
    }

    const workspace = await Workspace.findById(rule.workspace);
    const isMember =
      workspace &&
      (workspace.owner.toString() === req.user._id.toString() ||
        workspace.members.some((m) => m.user.toString() === req.user._id.toString()));

    if (!isMember && req.user.systemRole !== 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await AutomationRule.findByIdAndDelete(rule._id);

    return res.status(200).json({
      success: true,
      message: 'Automation rule deleted'
    });
  } catch (error) {
    next(error);
  }
};
