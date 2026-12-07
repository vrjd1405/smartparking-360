import React, { useState } from 'react';
import { useParking } from '../context/ParkingContext';
import type { ActivityEvent } from '../types/parking';
import { Activity, LogIn, LogOut, Info, Trash2, Radio, Clock } from 'lucide-react';

export const LiveActivityFeed: React.FC = () => {
  const { activityFeed, clearActivityFeed } = useParking();
  const [filter, setFilter] = useState<string>('all');

  const filteredEvents = activityFeed.filter((event) => {
    if (filter === 'all') return true;
    if (filter === 'entry-exit') return event.type === 'entry' || event.type === 'exit';
    if (filter === 'system') return event.type === 'esp32_connect' || event.type === 'esp32_disconnect';
    return event.severity === filter;
  });

  const getEventIcon = (type: ActivityEvent['type']) => {
    switch (type) {
      case 'entry':
        return <LogIn className="w-4 h-4 text-rose-400" />;
      case 'exit':
        return <LogOut className="w-4 h-4 text-emerald-400" />;
      case 'reserve':
        return <Clock className="w-4 h-4 text-amber-400" />;
      case 'esp32_connect':
      case 'esp32_disconnect':
        return <Radio className="w-4 h-4 text-cyan-400" />;
      default:
        return <Info className="w-4 h-4 text-slate-400" />;
    }
  };

  const getSeverityStyle = (severity: ActivityEvent['severity']) => {
    switch (severity) {
      case 'danger':
        return 'bg-rose-500/10 border-rose-500/25 text-rose-200';
      case 'success':
        return 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200';
      case 'warning':
        return 'bg-amber-500/10 border-amber-500/25 text-amber-200';
      case 'info':
      default:
        return 'bg-cyan-500/10 border-cyan-500/25 text-cyan-200';
    }
  };

  return (
    <div className="glass-card rounded-2xl p-4 flex flex-col h-full space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-cyan-500/10 border border-cyan-500/25 rounded-xl text-cyan-400">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Live Activity Stream</h3>
            <p className="text-[11px] text-slate-400">Gate triggers & ultrasonic bay events</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-2.5 py-1 inset-surface rounded-xl text-xs text-slate-300 focus:outline-none"
          >
            <option value="all">All Events</option>
            <option value="entry-exit">Entry/Exit</option>
            <option value="system">Hardware</option>
            <option value="danger">Occupied</option>
            <option value="success">Departures</option>
          </select>

          <button
            onClick={clearActivityFeed}
            className="p-1.5 text-slate-400 hover:text-rose-400 inset-surface rounded-xl transition"
            title="Clear Activity Log"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="space-y-2.5 overflow-y-auto max-h-[520px] custom-scrollbar pr-1">
        {filteredEvents.map((event) => (
          <div
            key={event.id}
            className={`p-3 rounded-xl border flex items-start justify-between space-x-3 transition duration-200 ${getSeverityStyle(
              event.severity
            )}`}
          >
            <div className="flex items-start space-x-2.5">
              <div className="p-1.5 bg-black/30 rounded-lg shrink-0 mt-0.5">{getEventIcon(event.type)}</div>
              <div>
                <p className="text-xs font-semibold text-white leading-snug">{event.description}</p>
                <div className="flex items-center space-x-2 mt-1 text-[10px] text-slate-400">
                  <span className="font-mono bg-black/30 px-1.5 py-0.5 rounded border border-white/10">
                    {event.slotId}
                  </span>
                  <span>#{event.id}</span>
                </div>
              </div>
            </div>

            <span className="text-[10px] font-mono text-slate-400 shrink-0">{event.timestamp}</span>
          </div>
        ))}

        {filteredEvents.length === 0 && (
          <div className="py-10 text-center text-xs text-slate-500">No recent activity matching filter.</div>
        )}
      </div>
    </div>
  );
};
