import React from 'react';
import { useParking } from '../context/ParkingContext';
import { Radio, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';

export const LiveSensorsView: React.FC = () => {
  const { slots, systemStatus } = useParking();
  const onlineCount = slots.filter((s) => s.sensorStatus === 'online').length;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            <span>ESP32 Sensor Array Diagnostics</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Live HC-SR04 Ultrasonic echo distances, bus voltage, and Wi-Fi link telemetry.
          </p>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>
              {onlineCount}/{slots.length} Sensors Online
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-medium">Sensor Protocol</div>
          <div className="text-xl font-bold text-cyan-300 mt-1 font-mono">HC-SR04 Trig / Echo</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Occupied threshold: &lt; {systemStatus.distanceThresholdCm} cm
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-medium">Active Transport</div>
          <div className="text-xl font-bold text-emerald-300 mt-1 font-mono uppercase">
            {systemStatus.isDemoMode ? 'Simulator' : systemStatus.transportMode}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Last ping: {systemStatus.lastPacketTime}</div>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-medium">Hardware Error Rate</div>
          <div className="text-xl font-bold text-indigo-300 mt-1 font-mono">{systemStatus.errorRate}%</div>
          <div className="text-[11px] text-slate-500 mt-1">Median outlier filter enabled</div>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/10 bg-black/20 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Individual Bay Sensor Telemetry</h3>
          <span className="text-xs text-slate-400 font-mono">Cycle: 1500ms</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-black/30 uppercase text-[10px] text-slate-400 tracking-wider font-semibold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Slot</th>
                <th className="py-3 px-4">Sensor Model</th>
                <th className="py-3 px-4">Bay State</th>
                <th className="py-3 px-4">Distance (cm)</th>
                <th className="py-3 px-4">Bus Volts</th>
                <th className="py-3 px-4">Signal RSSI</th>
                <th className="py-3 px-4">Health</th>
                <th className="py-3 px-4">Last Ping</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {slots.map((slot) => {
                const volts = (slot.voltage ?? 3.3).toFixed(2);
                const rssi = systemStatus.wifiSignalRssi + (slot.rssiOffset ?? 0);
                const isOffline = slot.sensorStatus === 'offline';

                return (
                  <tr key={slot.id} className="hover:bg-white/5 transition">
                    <td className="py-3 px-4 font-bold text-white">{slot.slotNumber}</td>
                    <td className="py-3 px-4 text-slate-400 font-sans">HC-SR04 Ultrasonic</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          slot.status === 'available'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : slot.status === 'occupied'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : slot.status === 'reserved'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {slot.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-cyan-300 font-bold">{slot.sensorDistanceCm} cm</td>
                    <td className="py-3 px-4 text-slate-300">{volts} V</td>
                    <td className="py-3 px-4 text-slate-300">{rssi} dBm</td>
                    <td className="py-3 px-4">
                      {isOffline ? (
                        <span className="text-rose-400 font-sans text-[11px] flex items-center space-x-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Offline</span>
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-sans text-[11px] flex items-center space-x-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Nominal</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-sans text-[11px]">{slot.lastUpdated}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
