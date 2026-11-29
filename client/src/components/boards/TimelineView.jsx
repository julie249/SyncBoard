import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, AlertCircle } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';

export const TimelineView = ({ cards = [], lists = [], onCardClick }) => {
  const [currentDate, setCurrentDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const daysArray = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

  const listMap = useMemo(() => {
    const map = {};
    lists.forEach((l) => {
      map[l._id] = l.name;
    });
    return map;
  }, [lists]);

  const { scheduledCards, unscheduledCards } = useMemo(() => {
    const scheduled = [];
    const unscheduled = [];
    cards.forEach((card) => {
      if (card.dueDate || card.startDate) {
        scheduled.push(card);
      } else {
        unscheduled.push(card);
      }
    });
    return { scheduledCards: scheduled, unscheduledCards: unscheduled };
  }, [cards]);

  const priorityBarColors = {
    Urgent: 'bg-rose-500 hover:bg-rose-600 text-white',
    High: 'bg-amber-500 hover:bg-amber-600 text-white',
    Medium: 'bg-indigo-500 hover:bg-indigo-600 text-white',
    Low: 'bg-emerald-500 hover:bg-emerald-600 text-white'
  };

  const getBarPosition = (card) => {
    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month, daysInMonth, 23, 59, 59);

    const rawStart = card.startDate ? new Date(card.startDate) : new Date(card.dueDate);
    const rawEnd = card.dueDate ? new Date(card.dueDate) : new Date(card.startDate);

    const start = rawStart <= rawEnd ? rawStart : rawEnd;
    const end = rawEnd >= rawStart ? rawEnd : rawStart;

    if (end < monthStart || start > monthEnd) {
      return null;
    }

    const clampedStart = start < monthStart ? monthStart : start;
    const clampedEnd = end > monthEnd ? monthEnd : end;

    const startDay = clampedStart.getDate();
    const endDay = clampedEnd.getDate();
    const spanDays = Math.max(1, endDay - startDay + 1);

    const leftPercent = ((startDay - 1) / daysInMonth) * 100;
    const widthPercent = (spanDays / daysInMonth) * 100;

    return { leftPercent, widthPercent };
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Timeline Toolbar */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
        <div className="flex items-center gap-3">
          <CalendarIcon className="w-4 h-4 text-indigo-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">{monthName}</h2>
          <span className="text-xs text-slate-500">
            ({scheduledCards.length} scheduled, {unscheduledCards.length} unscheduled)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            title="Previous Month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1))}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Today
          </button>
          <button
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            title="Next Month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Gantt Grid */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-[900px]">
          {/* Header Row */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 bg-slate-50 dark:bg-slate-950">
            <div className="w-64 shrink-0 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-r border-slate-200 dark:border-slate-800">
              Task
            </div>
            <div className="flex-1 grid" style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))` }}>
              {daysArray.map((day) => {
                const isToday = isCurrentMonth && day === today.getDate();
                return (
                  <div
                    key={day}
                    className={`py-2 text-center text-[10px] font-bold border-r border-slate-100 dark:border-slate-800/60 ${
                      isToday
                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scheduled Rows */}
          {scheduledCards.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No tasks with start or due dates yet. Click any task below to set dates.
            </div>
          ) : (
            scheduledCards.map((card) => {
              const bar = getBarPosition(card);
              return (
                <div
                  key={card._id}
                  onClick={() => onCardClick(card)}
                  className="flex border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <div className="w-64 shrink-0 px-4 py-3 border-r border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {card.title}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {listMap[card.list] || 'List'}
                      </p>
                    </div>
                    {card.assignedTo?.[0] && (
                      <Avatar user={card.assignedTo[0]} size="xs" />
                    )}
                  </div>

                  <div className="flex-1 relative py-2.5">
                    {/* Vertical day guide lines */}
                    <div
                      className="absolute inset-0 grid pointer-events-none"
                      style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))` }}
                    >
                      {daysArray.map((d) => (
                        <div
                          key={d}
                          className={`border-r border-slate-100/70 dark:border-slate-800/40 ${
                            isCurrentMonth && d === today.getDate() ? 'bg-indigo-500/5' : ''
                          }`}
                        />
                      ))}
                    </div>

                    {bar ? (
                      <div
                        className={`relative h-6 rounded-lg px-2 flex items-center text-[11px] font-semibold shadow-sm truncate transition-colors ${
                          priorityBarColors[card.priority] || priorityBarColors.Medium
                        }`}
                        style={{
                          marginLeft: `${bar.leftPercent}%`,
                          width: `${bar.widthPercent}%`
                        }}
                        title={`${card.title} (${card.priority})`}
                      >
                        <span className="truncate">{card.title}</span>
                      </div>
                    ) : (
                      <div className="h-6 flex items-center px-3 text-[10px] text-slate-400 italic">
                        Scheduled in another month
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Unscheduled Section */}
          {unscheduledCards.length > 0 && (
            <div className="border-t-2 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 p-4">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-3">
                <AlertCircle className="w-3.5 h-3.5" />
                Unscheduled Tasks ({unscheduledCards.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {unscheduledCards.map((card) => (
                  <button
                    key={card._id}
                    onClick={() => onCardClick(card)}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-left transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {card.title}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {listMap[card.list] || 'List'} • Click to set dates
                      </p>
                    </div>
                    <Badge variant={card.priority === 'Urgent' ? 'danger' : 'default'}>
                      {card.priority}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
