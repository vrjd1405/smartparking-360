import React from 'react';
import {
  LayoutDashboard,
  ParkingSquare,
  Radio,
  BarChart3,
  CarFront,
  CloudSun,
  Cpu,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';

export type NavTab = 'dashboard' | 'map' | 'sensors' | 'analytics' | 'entry-exit' | 'environment' | 'system';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelectTab }) => {
  const { systemStatus, slots } = useParking();
  const onlineCount = slots.filter((s) => s.sensorStatus === 'online').length;
  const freeCount = slots.filter((s) => s.status === 'available').length;

  const systemBadge = systemStatus.isDemoMode
    ? 'DEMO'
    : systemStatus.isConnected
    ? systemStatus.transportMode.toUpperCase()
    : 'WAIT';

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Command Center', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'map', label: 'Parking Floorplan', icon: <ParkingSquare className="w-5 h-5" />, badge: `${freeCount} free` },
    { id: 'sensors', label: 'Live Sensors', icon: <Radio className="w-5 h-5" />, badge: `${onlineCount}/${slots.length}` },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'entry-exit', label: 'Entry / Exit Gate', icon: <CarFront className="w-5 h-5" /> },
    { id: 'environment', label: 'Environment', icon: <CloudSun className="w-5 h-5" /> },
    { id: 'system', label: 'ESP32 Studio', icon: <Cpu className="w-5 h-5" />, badge: systemBadge },
  ];

  return (
    <aside className="w-full md:w-64 glass-panel border-y-0 border-l-0 p-4 flex flex-col justify-between shrink-0">
      <div className="space-y-6">
        <div>
          <h2 className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            Navigation
          </h2>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/10 text-cyan-300 border border-cyan-400/35 shadow-lg shadow-cyan-500/5'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className={`transition-colors ${isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'}`}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    {item.badge && (
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          item.badge === 'DEMO'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : item.badge === 'WAIT'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : item.id === 'system'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight
                      className={`w-4 h-4 transition-transform ${
                        isActive ? 'text-cyan-400 translate-x-0.5' : 'text-slate-600 opacity-0 group-hover:opacity-100'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Telemetry Card */}
        <div className="p-3.5 inset-surface rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>Telemetry Link</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono">{systemStatus.lastPacketTime}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="bg-black/25 p-2 rounded-xl border border-white/5">
              <div className="text-slate-400 text-[10px]">Wi-Fi RSSI</div>
              <div className="font-bold text-cyan-400 font-mono">{systemStatus.wifiSignalRssi} dBm</div>
            </div>
            <div className="bg-black/25 p-2 rounded-xl border border-white/5">
              <div className="text-slate-400 text-[10px]">Packets</div>
              <div className="font-bold text-indigo-300 font-mono">{systemStatus.packetCount}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between">
        <span>Smart Park 360</span>
        <span className="font-mono text-cyan-400/90">ESP32 v4.0</span>
      </div>
    </aside>
  );
};
