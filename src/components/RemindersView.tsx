import React, { useMemo, useState } from 'react';
import { AlarmClock, Bell, Check, Plus, Trash2 } from 'lucide-react';
import { ReminderItem } from '../types';

interface RemindersViewProps {
  reminders: ReminderItem[];
  onAdd: (title: string, timeLabel: string, kind: 'alarm' | 'reminder') => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

type FilterMode = 'all' | 'alarm' | 'reminder' | 'completed';

export const RemindersView: React.FC<RemindersViewProps> = ({
  reminders,
  onAdd,
  onToggle,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [timeLabel, setTimeLabel] = useState('');
  const [kind, setKind] = useState<'alarm' | 'reminder'>('reminder');
  const [filter, setFilter] = useState<FilterMode>('all');

  const filtered = useMemo(() => {
    return reminders.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'completed') return item.completed;
      return item.kind === filter;
    });
  }, [reminders, filter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim(), timeLabel.trim() || 'Today · Anytime', kind);
    setTitle('');
    setTimeLabel('');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
          Reminders & Alarms
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Saved locally here and backed by Room Database plus Android AlarmClock intents inside the exported app.
        </p>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 rounded-2xl bg-[#0B1020] border border-slate-800/80 grid grid-cols-1 md:grid-cols-12 gap-3"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What should YESMIN remind you about?"
          className="md:col-span-5 px-3.5 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60"
        />
        <input
          type="text"
          value={timeLabel}
          onChange={(e) => setTimeLabel(e.target.value)}
          placeholder="Time (e.g. Tomorrow · 7:30 AM)"
          className="md:col-span-3 px-3.5 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/60"
        />
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as 'alarm' | 'reminder')}
          aria-label="Entry type"
          className="md:col-span-2 px-3 py-2.5 text-sm rounded-xl bg-[#05070E] border border-slate-800 text-slate-200 focus:outline-none focus:border-blue-500/60"
        >
          <option value="reminder">Reminder</option>
          <option value="alarm">Alarm</option>
        </select>
        <button
          type="submit"
          disabled={!title.trim()}
          className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      {/* Filter Segmented Control */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B1020] border border-slate-800/80">
        {([
          { id: 'all', label: 'All' },
          { id: 'reminder', label: 'Reminders' },
          { id: 'alarm', label: 'Alarms' },
          { id: 'completed', label: 'Done' },
        ] as { id: FilterMode; label: string }[]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filter === tab.id
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="rounded-2xl bg-[#0B1020] border border-slate-800/80 divide-y divide-slate-800/80">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No {filter === 'all' ? 'reminders or alarms' : filter} yet. Add one above to get started.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-900/40 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggle(item.id)}
                  aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                  className={`flex items-center justify-center w-5 h-5 rounded-md border shrink-0 transition-colors cursor-pointer ${
                    item.completed
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'border-slate-600 hover:border-blue-400'
                  }`}
                >
                  {item.completed && <Check className="w-3.5 h-3.5" />}
                </button>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium truncate ${
                      item.completed ? 'line-through text-slate-500' : 'text-slate-100'
                    }`}
                  >
                    {item.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400 tabular-nums">
                    {item.kind === 'alarm' ? (
                      <AlarmClock className="w-3.5 h-3.5 text-violet-400" />
                    ) : (
                      <Bell className="w-3.5 h-3.5 text-blue-400" />
                    )}
                    <span>{item.kind === 'alarm' ? 'Alarm' : 'Reminder'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.timeLabel}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete ${item.title}`}
                className="p-2 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800/70 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
