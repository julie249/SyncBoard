import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Trello,
  CheckSquare,
  Users,
  Clock,
  X,
  ArrowRight
} from 'lucide-react';
import api from '../../api/axios';
import { Avatar } from './Avatar';

const RECENT_KEY = 'syncboard_recent_searches';

export const CommandPalette = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ cards: [], boards: [], members: [] });
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Global Cmd+K / Ctrl+K and custom event listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleCustomOpen = () => setIsOpen(true);

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-command-palette', handleCustomOpen);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-command-palette', handleCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults({ cards: [], boards: [], members: [] });
      setActiveIndex(0);
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ cards: [], boards: [], members: [] });
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api.get('/search/global', { params: { q: trimmed } });
        if (res.data.success) {
          setResults(res.data.results);
          setActiveIndex(0);
        }
      } catch (err) {
        console.error('Global search error:', err);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const saveRecent = (term) => {
    if (!term.trim()) return;
    const updated = [term.trim(), ...recentSearches.filter((t) => t !== term.trim())].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  };

  const flatItems = [
    ...results.cards.map((c) => ({ type: 'card', item: c })),
    ...results.boards.map((b) => ({ type: 'board', item: b })),
    ...results.members.map((m) => ({ type: 'member', item: m }))
  ];

  const handleSelect = (entry) => {
    saveRecent(query);
    setIsOpen(false);
    if (entry.type === 'card' && entry.item.board?._id) {
      navigate(`/boards/${entry.item.board._id}`);
    } else if (entry.type === 'board') {
      navigate(`/boards/${entry.item._id}`);
    } else if (entry.type === 'member') {
      navigate('/my-tasks');
    }
  };

  const handleInputKeyDown = (e) => {
    if (flatItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter' && flatItems[activeIndex]) {
      e.preventDefault();
      handleSelect(flatItems[activeIndex]);
    }
  };

  if (!isOpen) return null;

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/60 backdrop-blur-sm"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-indigo-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search tasks, boards, or team members..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!query.trim() ? (
            <div>
              <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Recent Searches
              </p>
              {recentSearches.length === 0 ? (
                <p className="px-2 py-6 text-center text-xs text-slate-400">
                  Type to search across tasks, boards, and members.
                </p>
              ) : (
                <div className="space-y-1">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      onClick={() => setQuery(term)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : loading ? (
            <div className="py-10 text-center text-xs text-slate-400">Searching...</div>
          ) : flatItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No results found for "{query}".
            </div>
          ) : (
            <>
              {/* Tasks */}
              {results.cards.length > 0 && (
                <div>
                  <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-500" />
                    Tasks ({results.cards.length})
                  </p>
                  <div className="space-y-1">
                    {results.cards.map((card) => {
                      runningIndex += 1;
                      const idx = runningIndex;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={card._id}
                          onClick={() => handleSelect({ type: 'card', item: card })}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{card.title}</p>
                            <p className={`text-[11px] truncate ${isActive ? 'text-indigo-100' : 'text-slate-500'}`}>
                              {card.board?.name} {card.list?.name ? `• ${card.list.name}` : ''} • {card.priority}
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Boards */}
              {results.boards.length > 0 && (
                <div>
                  <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <Trello className="w-3.5 h-3.5 text-emerald-500" />
                    Boards ({results.boards.length})
                  </p>
                  <div className="space-y-1">
                    {results.boards.map((board) => {
                      runningIndex += 1;
                      const idx = runningIndex;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={board._id}
                          onClick={() => handleSelect({ type: 'board', item: board })}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{board.name}</p>
                            <p className={`text-[11px] truncate ${isActive ? 'text-indigo-100' : 'text-slate-500'}`}>
                              Workspace: {board.workspace?.name || 'Workspace'}
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Members */}
              {results.members.length > 0 && (
                <div>
                  <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-500" />
                    Members ({results.members.length})
                  </p>
                  <div className="space-y-1">
                    {results.members.map((member) => {
                      runningIndex += 1;
                      const idx = runningIndex;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={member._id}
                          onClick={() => handleSelect({ type: 'member', item: member })}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-colors ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar user={member} size="xs" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{member.name}</p>
                              <p className={`text-[11px] truncate ${isActive ? 'text-indigo-100' : 'text-slate-500'}`}>
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
