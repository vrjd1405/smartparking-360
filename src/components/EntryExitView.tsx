import React, { useState } from 'react';
import { useParking } from '../context/ParkingContext';
import { CartoonVehicle } from './CartoonVehicle';
import { CarFront, LogIn, LogOut } from 'lucide-react';

export const EntryExitView: React.FC = () => {
  const { entryCount, exitCount, gateLogs, simulateVehicleEntry, simulateVehicleExit, sendGateCommand } =
    useParking();
  const [gateStatus, setGateStatus] = useState<'closed' | 'opening' | 'open'>('closed');
  const [activeDirection, setActiveDirection] = useState<'entry' | 'exit' | null>(null);
  const [lastActionMsg, setLastActionMsg] = useState('SG90 Servo Barrier armed. Standby.');

  const handleGateEntry = () => {
    setGateStatus('opening');
    setActiveDirection('entry');
    setLastActionMsg('RFID verified! Raising boom barrier for entry...');
    void sendGateCommand('open');

    setTimeout(() => {
      setGateStatus('open');
      simulateVehicleEntry();
      setLastActionMsg('Cartoon vehicle entered bay. Lowering barrier...');
      setTimeout(() => {
        setGateStatus('closed');
        setActiveDirection(null);
        setLastActionMsg('Barrier closed. Standby mode.');
        void sendGateCommand('close');
      }, 1600);
    }, 1000);
  };

  const handleGateExit = () => {
    setGateStatus('opening');
    setActiveDirection('exit');
    setLastActionMsg('Exit ticket cleared. Raising boom barrier...');
    void sendGateCommand('open');

    setTimeout(() => {
      setGateStatus('open');
      simulateVehicleExit();
      setLastActionMsg('Vehicle departed facility. Lowering barrier...');
      setTimeout(() => {
        setGateStatus('closed');
        setActiveDirection(null);
        setLastActionMsg('Barrier closed. Standby mode.');
        void sendGateCommand('close');
      }, 1600);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <CarFront className="w-5 h-5 text-cyan-400" />
            <span>Automated Entry & Exit Gate Control</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            ESP32 SG90 Servo boom barrier telemetry synced with `/api/esp32/gate` & live access log.
          </p>
        </div>

        <div className="px-3 py-1.5 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-xs text-cyan-300 font-mono">
          Gate Controller: #GATE-01 (GPIO 13)
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gate Visual & Controls */}
        <div className="glass-card rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Boom Barrier & Lane Stage</h3>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                gateStatus === 'closed'
                  ? 'bg-slate-800 text-slate-300 border border-slate-700'
                  : gateStatus === 'opening'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              }`}
            >
              {gateStatus.toUpperCase()}
            </span>
          </div>

          {/* Animated Gate Stage with Cartoon Car */}
          <div
            className="h-48 rounded-2xl border border-white/10 flex flex-col items-center justify-between relative overflow-hidden p-4"
            style={{ background: 'var(--bg-asphalt)' }}
          >
            {/* Dashed road strip */}
            <div
              className="absolute inset-y-4 left-1/2 -translate-x-1/2 w-0.5 border-l-2 border-dashed opacity-50"
              style={{ borderColor: 'var(--road-dash)' }}
            />

            {/* Barrier Post + Arm */}
            <div className="relative z-10 w-full flex items-center justify-center pt-4">
              <div className="w-6 h-10 rounded-lg bg-amber-500 border-2 border-slate-900 shadow-lg flex items-center justify-center">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    gateStatus === 'open' ? 'bg-emerald-300' : 'bg-rose-400'
                  }`}
                />
              </div>
              <div
                className={`w-44 h-3.5 origin-left rounded-r-full border border-slate-900 transition-transform duration-700 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_12px,#f8fafc_12px,#f8fafc_24px)] shadow-md ${
                  gateStatus === 'open'
                    ? '-rotate-45'
                    : gateStatus === 'opening'
                    ? '-rotate-20'
                    : 'rotate-0'
                }`}
              />
            </div>

            {/* Passing Cartoon Vehicle */}
            <div className="relative z-10 h-20 flex items-center justify-center">
              {activeDirection ? (
                <div className="animate-car-park">
                  <CartoonVehicle
                    type={activeDirection === 'entry' ? 'ev' : 'car'}
                    color={activeDirection === 'entry' ? '#38bdf8' : '#f43f5e'}
                    size="sm"
                    facing={activeDirection === 'entry' ? 'up' : 'down'}
                  />
                </div>
              ) : (
                <span className="text-[11px] font-mono text-slate-400 bg-black/50 px-3 py-1 rounded-full border border-white/10">
                  {lastActionMsg}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleGateEntry}
              disabled={gateStatus !== 'closed'}
              className="py-3 px-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/20"
            >
              <LogIn className="w-4 h-4" />
              <span>Trigger Entry Gate</span>
            </button>

            <button
              onClick={handleGateExit}
              disabled={gateStatus !== 'closed'}
              className="py-3 px-4 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition flex items-center justify-center space-x-2 shadow-lg shadow-rose-600/20"
            >
              <LogOut className="w-4 h-4" />
              <span>Trigger Exit Gate</span>
            </button>
          </div>
        </div>

        {/* Counter Stats & Live Logs */}
        <div className="glass-card rounded-2xl p-6 space-y-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-4">Traffic Counter Summary</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="inset-surface p-4 rounded-2xl">
                <span className="text-xs text-slate-400 font-medium">Total Entries</span>
                <div className="text-3xl font-black text-emerald-400 font-mono mt-1">{entryCount}</div>
                <span className="text-[10px] text-slate-500 mt-1 block">Verified gate entries</span>
              </div>

              <div className="inset-surface p-4 rounded-2xl">
                <span className="text-xs text-slate-400 font-medium">Total Exits</span>
                <div className="text-3xl font-black text-rose-400 font-mono mt-1">{exitCount}</div>
                <span className="text-[10px] text-slate-500 mt-1 block">Completed departures</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Live Gate Access Logs</h4>
            <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
              {gateLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 inset-surface rounded-xl flex items-center justify-between text-xs"
                >
                  <div className="flex items-center space-x-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.direction === 'Entry'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {log.direction}
                    </span>
                    <span className="font-mono font-bold text-white">{log.plate}</span>
                    <span className="text-slate-400 text-[11px]">→ Bay {log.slot}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">{log.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
