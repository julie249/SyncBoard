import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  X,
  Layers,
  ExternalLink
} from 'lucide-react';
import api from '../api/axios';
import { useWorkspace } from '../context/WorkspaceContext';
import { TaskDetailModal } from '../components/cards/TaskDetailModal';
import { Badge } from '../components/common/Badge';
import toast from 'react-hot-toast';

export const CalendarPage = () => {
  const { currentWorkspace } = useWorkspace();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed (0 = January, 11 = December)

  // Calculate days in month and starting day of week
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const fetchCalendarTasks = async () => {
    if (!currentWorkspace) return;
    try {
      setLoading(true);
      // Query with 1-day buffer before and after to safely absorb local/UTC timezone differences
      const start = new Date(year, month, 0, 0, 0, 0).toISOString();
      const end = new Date(year, month + 1, 1, 23, 59, 59).toISOString();

      const res = await api.get(
        `/calendar/workspace/${currentWorkspace._id}?start=${start}&end=${end}`
      );
      if (res.data.success) {
        setTasks(res.data.tasks || []);
      }
    } catch (err) {
      console.error('Failed to load calendar tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendarTasks();
  }, [currentWorkspace?._id, year, month]);

  // Navigate to previous month (handles January -> December transition cleanly)
  const handlePrevMonth = () => {
    setCurrentDate((prev) => {
      const y = prev.getFullYear();
      const m = prev.getMonth();
      return m === 0 ? new Date(y - 1, 11, 1) : new Date(y, m - 1, 1);
    });
    setSelectedDay(null);
  };

  // Navigate to next month (handles December -> January transition cleanly)
  const handleNextMonth = () => {
    setCurrentDate((prev) => {
      const y = prev.getFullYear();
      const m = prev.getMonth();
      return m === 11 ? new Date(y + 1, 0, 1) : new Date(y, m + 1, 1);
    });
    setSelectedDay(null);
  };

  // Return to today's date
  const handleToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDay(now.getDate());
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  // Group tasks by day of current month using useMemo
  const tasksByDay = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      if (!t.dueDate) return;
      const d = new Date(t.dueDate);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(t);
      }
    });
    return map;
  }, [tasks, year, month]);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

  // Tasks for currently clicked date
  const selectedDayTasks = selectedDay ? tasksByDay[selectedDay] || [] : [];

  return (
    <div className="space-y-6 pb-12">
      {/* Calendar Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {monthName} {year}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tasks.length} task{tasks.length !== 1 ? 's' : ''} scheduled this month
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToday}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors shadow-sm"
          >
            Today
          </button>
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
            <button
              onClick={handlePrevMonth}
              className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              title="Previous Month"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-700" />
            <button
              onClick={handleNextMonth}
              className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              title="Next Month"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Days of week header */}
        <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          {daysOfWeek.map((day) => (
            <div
              key={day}
              className="py-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Days cells */}
        <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 dark:divide-slate-800 border-b border-slate-100 dark:border-slate-800">
          {/* Empty cells before month start */}
          {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
            <div
              key={`empty-${idx}`}
              className="min-h-[110px] p-2 bg-slate-50/40 dark:bg-slate-950/20"
            />
          ))}

          {/* Days of current month */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNumber = idx + 1;
            const dayTasks = tasksByDay[dayNumber] || [];
            const isToday = isCurrentMonth && today.getDate() === dayNumber;
            const isSelected = selectedDay === dayNumber;

            return (
              <div
                key={`day-${dayNumber}`}
                onClick={() => setSelectedDay(isSelected ? null : dayNumber)}
                className={`min-h-[110px] p-2 flex flex-col justify-between transition-all cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/60 ${
                  isSelected
                    ? 'ring-2 ring-indigo-500 dark:ring-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/30 z-10 rounded-sm'
                    : isToday
                    ? 'bg-indigo-50/20 dark:bg-indigo-950/20'
                    : ''
                }`}
                title={`Click to view tasks for ${monthName} ${dayNumber}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                      isToday
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : isSelected
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300 font-extrabold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {dayNumber}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {dayTasks.length}
                    </span>
                  )}
                </div>

                {/* Task Chips inside calendar cell */}
                <div className="mt-1 space-y-1 overflow-y-auto max-h-20">
                  {dayTasks.map((t) => {
                    const isCompleted = t.list?.name?.toLowerCase().includes('done');
                    const isOverdue =
                      new Date(t.dueDate) < today && !isCompleted;

                    return (
                      <button
                        key={t._id}
                        onClick={(e) => {
                          e.stopPropagation(); // Avoid toggling day selection when clicking specific card
                          setSelectedCardId(t._id);
                        }}
                        className={`w-full text-left px-2 py-1 rounded-md text-[11px] font-medium truncate transition-colors flex items-center gap-1 shadow-xs ${
                          isCompleted
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100'
                            : isOverdue
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-100'
                            : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 hover:bg-indigo-100'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-2.5 h-2.5 shrink-0 text-emerald-600" />
                        ) : isOverdue ? (
                          <AlertCircle className="w-2.5 h-2.5 shrink-0 text-rose-600" />
                        ) : null}
                        <span className="truncate">{t.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Date Tasks Section (Clicking any date displays this view) */}
      {selectedDay !== null && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                <Clock className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Scheduled Tasks for {monthName} {selectedDay}, {year}
              </h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                {selectedDayTasks.length} task{selectedDayTasks.length !== 1 ? 's' : ''}
              </span>
            </div>
            <button
              onClick={() => setSelectedDay(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Close date view"
              aria-label="Close date view"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedDayTasks.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
              No tasks scheduled for this date.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {selectedDayTasks.map((t) => {
                const isCompleted = t.list?.name?.toLowerCase().includes('done');
                const isOverdue = new Date(t.dueDate) < today && !isCompleted;

                return (
                  <div
                    key={t._id}
                    onClick={() => setSelectedCardId(t._id)}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-600/60 bg-white dark:bg-slate-800/40 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
                          {t.title}
                        </h3>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </div>
                      {t.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                          {t.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-[11px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {t.board?.name && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            <Layers className="w-2.5 h-2.5" />
                            {t.board.name}
                          </span>
                        )}
                        {t.list?.name && (
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            in <strong className="text-slate-700 dark:text-slate-300">{t.list.name}</strong>
                          </span>
                        )}
                      </div>
                      <Badge variant={t.priority || 'Medium'} size="sm">
                        {t.priority || 'Medium'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Task Detail Modal */}
      {selectedCardId && (
        <TaskDetailModal
          isOpen={!!selectedCardId}
          onClose={() => setSelectedCardId(null)}
          cardId={selectedCardId}
          onCardUpdated={() => fetchCalendarTasks()}
          onCardDeleted={() => {
            fetchCalendarTasks();
            setSelectedCardId(null);
          }}
        />
      )}
    </div>
  );
};
