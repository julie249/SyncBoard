import { AutomationRule } from '../models/AutomationRule.js';
import { Card } from '../models/Card.js';
import { createNotification } from './notificationService.js';
import { recordActivity } from './activityService.js';

const evaluateCondition = (condition, card) => {
  const { field, operator, value } = condition;
  let actual = card[field];

  if (field === 'list' && actual && typeof actual === 'object' && actual._id) {
    actual = actual._id.toString();
  } else if (field === 'list' && actual) {
    actual = actual.toString();
  }

  switch (operator) {
    case 'equals':
      return String(actual ?? '') === String(value ?? '');
    case 'not_equals':
      return String(actual ?? '') !== String(value ?? '');
    case 'contains':
      if (Array.isArray(actual)) {
        return actual.some((item) => {
          const str = typeof item === 'object' ? item.name || item._id?.toString() : String(item);
          return str === String(value);
        });
      }
      return String(actual ?? '').toLowerCase().includes(String(value ?? '').toLowerCase());
    case 'is_empty':
      return Array.isArray(actual) ? actual.length === 0 : !actual;
    case 'is_not_empty':
      return Array.isArray(actual) ? actual.length > 0 : Boolean(actual);
    default:
      return true;
  }
};

export const executeAutomations = async (trigger, card, context = {}) => {
  try {
    if (!context.workspaceId || !card) return;

    const rules = await AutomationRule.find({
      workspace: context.workspaceId,
      trigger,
      enabled: true
    });

    if (!rules.length) return;

    for (const rule of rules) {
      if (rule.board && card.board && rule.board.toString() !== card.board.toString()) {
        continue;
      }

      const conditionsMet = (rule.conditions || []).every((cond) =>
        evaluateCondition(cond, card)
      );

      if (!conditionsMet) continue;

      let cardModified = false;

      for (const action of rule.actions || []) {
        const params = action.params || {};

        if (action.type === 'CHANGE_PRIORITY' && params.priority) {
          if (['Low', 'Medium', 'High', 'Urgent'].includes(params.priority)) {
            await Card.findByIdAndUpdate(card._id, { priority: params.priority });
            cardModified = true;
          }
        } else if (action.type === 'ADD_LABEL' && params.name) {
          const exists = (card.labels || []).some((l) => l.name === params.name);
          if (!exists) {
            await Card.findByIdAndUpdate(card._id, {
              $push: {
                labels: { name: params.name, color: params.color || '#6366F1' }
              }
            });
            cardModified = true;
          }
        } else if (action.type === 'SEND_NOTIFICATION') {
          const recipients =
            card.assignedTo?.length > 0
              ? card.assignedTo.map((u) => u._id || u)
              : context.actorId
              ? [context.actorId]
              : [];

          for (const recipient of recipients) {
            await createNotification({
              recipient,
              sender: context.actorId || recipient,
              type: 'system',
              title: `Automation: ${rule.name}`,
              message: params.message || `Rule "${rule.name}" triggered on "${card.title}"`,
              entityId: card._id,
              entityType: 'Card'
            });
          }
        } else if (action.type === 'LOG_ACTIVITY') {
          await recordActivity({
            workspaceId: context.workspaceId,
            boardId: card.board,
            cardId: card._id,
            actorId: context.actorId,
            action: 'automation:executed',
            description: params.description || `Automation "${rule.name}" ran on "${card.title}"`
          });
        }
      }

      rule.executionCount = (rule.executionCount || 0) + 1;
      rule.lastExecutedAt = new Date();
      await rule.save();

      if (cardModified) {
        // Activity note for automated card mutation
        await recordActivity({
          workspaceId: context.workspaceId,
          boardId: card.board,
          cardId: card._id,
          actorId: context.actorId,
          action: 'automation:executed',
          description: `Automation "${rule.name}" updated "${card.title}"`
        });
      }
    }
  } catch (err) {
    console.error('Automation execution error:', err.message);
  }
};
