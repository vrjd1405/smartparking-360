import React from 'react';
import { useParking } from '../context/ParkingContext';
import {
  CheckCircle2,
  Car,
  Percent,
  Radio,
  LogIn,
  LogOut,
  Cpu,
  Wifi,
  Clock,
} from 'lucide-react';

export const MetricsOverview: React.FC = () => {
  const { slots, systemStatus, entryCount, exitCount } = useParking();

  const totalSlots = slots.length;
  const availableSlots = slots.filter((s) => s.status === 'available').length;
  const occupiedSlots = slots.filter((s) => s.status === 'occupied').length;
  const reservedSlots = slots.filter((s) => s.status === 'reserved').length;
  const offlineSlots = slots.filter((s) => s.status === 'offline').length;

  const occupancyPct = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;

  const formatUptime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Available Capacity */}
      <div className="glass-card rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group">
        <div className="absolute -top-6 -right-6 w-28 h-28 bg-emerald-500/15 rounded-full blur-2xl group-hover:bg-emerald-500/25 transition-all" />

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Available Bays</span>
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-emerald-400 tracking-tight font-display">{availableSlots}</span>
            <span className="text-slate-400 text-sm font-medium">/ {totalSlots} open</span>
          </div>
          <div className="w-full bg-slate-800/80 rounded-full h-2 mt-3 overflow-hidden">
            <div
              className="bg-emerald-400 h-2 rounded-full transition-all duration-500 glow-green"
              style={{ width: `${(availableSlots / Math.max(1, totalSlots)) * 100}%` }}
            />
          </div>
        </div>

        <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
          <span>
            Reserved: <strong className="text-amber-400">{reservedSlots}</strong>
          </span>
          <span>
            Offline: <strong className="text-slate-400">{offlineSlots}</strong>
          </span>
        </div>
      </div>

      {/* 2. Occupied Bays */}
      <div className="glass-card rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group">
        <div className="absolute -top-6 -right-6 w-28 h-28 bg-rose-500/15 rounded-full blur-2xl group-hover:bg-rose-500/25 transition-all" />

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Parked Vehicles</span>
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400">
            <Car className="w-5 h-5" />
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black text-rose-400 tracking-tight font-display">{occupiedSlots}</span>
            <span className="text-slate-400 text-sm font-medium">cars inside</span>
          </div>
          <div className="w-full bg-slate-800/80 rounded-full h-2 mt-3 overflow-hidden">
            <div
              className="bg-rose-500 h-2 rounded-full transition-all duration-500 glow-red"
              style={{ width: `${(occupiedSlots / Math.max(1, totalSlots)) * 100}%` }}
            />
          </div>
        </div>

        <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
          <span>Lot Load</span>
          <span className="font-bold text-rose-300 font-mono">{occupancyPct}%</span>
        </div>
      </div>

      {/* 3. Occupancy Gauge */}
      <div className="glass-card rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group">
        <div className="absolute -top-6 -right-6 w-28 h-28 bg-cyan-500/15 rounded-full blur-2xl group-hover:bg-cyan-500/25 transition-all" />

        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Occupancy Gauge</span>
          <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400">
            <Percent className="w-5 h-5" />
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div>
            <div className="text-3xl font-black text-cyan-300 tracking-tight font-display">{occupancyPct}%</div>
            <div className="text-slate-400 text-xs font-medium mt-0.5">
              {occupancyPct > 80 ? 'Peak Load' : occupancyPct > 50 ? 'Moderate Flow' : 'Optimal Space'}
            </div>
          </div>

          <div className="relative w-14 h-14 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="28" cy="28" r="22" stroke="currentColor" strokeWidth="5" className="text-slate-800" fill="transparent" />
              <circle
                cx="28"
                cy="28"
                r="22"
                stroke="currentColor"
                strokeWidth="5"
                className="text-cyan-400 transition-all duration-700"
                strokeDasharray={138}
                strokeDashoffset={138 - (138 * occupancyPct) / 100}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
          </div>
        </div>

        <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
          <span className="flex items-center space-x-1">
            <LogIn className="w-3 h-3 text-emerald-400" />
            <span>
              In: <strong className="text-emerald-300 font-mono">{entryCount}</strong>
            </span>
          </span>
          <span className="flex items-center space-x-1">
            <LogOut className="w-3 h-3 text-rose-400" />
            <span>
              Out: <strong className="text-rose-300 font-mono">{exitCount}</strong>
            </span>
          </span>
        </div>
      </div>

      {/* 4. ESP32 Node & Transport */}
      <div className="glass-card rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden group">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">ESP32 Node</span>
          <div
            className={`p-2.5 rounded-xl border ${
              systemStatus.isDemoMode
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : systemStatus.isConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            <Radio className="w-5 h-5" />
          </div>
        </div>

        <div className="mt-2">
          <div className="flex items-center space-x-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                systemStatus.isDemoMode
                  ? 'bg-amber-400 animate-pulse'
                  : systemStatus.isConnected
                  ? 'bg-emerald-400 animate-ping'
                  : 'bg-rose-500'
              }`}
            />
            <span className="text-lg font-bold text-white tracking-wide font-display">
              {systemStatus.isDemoMode
                ? 'DEMO SIM'
                : systemStatus.isConnected
                ? `LIVE • ${systemStatus.transportMode.toUpperCase()}`
                : 'LISTENING'}
            </span>
          </div>

          <div className="text-xs text-slate-400 mt-1 flex items-center space-x-1">
            <Clock className="w-3 h-3 text-slate-500" />
            <span>
              Packet: <strong className="text-slate-200 font-mono">{systemStatus.lastPacketTime}</strong>
            </span>
          </div>
        </div>

        <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
          <span className="flex items-center space-x-1">
            <Cpu className="w-3 h-3 text-cyan-400" />
            <span>
              <strong className="text-slate-200 font-mono">{formatUptime(systemStatus.uptimeSeconds)}</strong>
            </span>
          </span>
          <span className="flex items-center space-x-1">
            <Wifi className="w-3 h-3 text-indigo-400" />
            <strong className="text-slate-300 font-mono">{systemStatus.wifiSignalRssi} dBm</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
