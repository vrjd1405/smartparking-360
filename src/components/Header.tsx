import React, { useState } from 'react';
import { useParking } from '../context/ParkingContext';
import type { AppTheme } from '../types/parking';
import {
  Car,
  CloudSun,
  Sun,
  CloudRain,
  CloudFog,
  Snowflake,
  CloudLightning,
  Cloud,
  MapPin,
  Clock,
  Calendar,
  Settings,
  LogOut,
  LogIn,
  RefreshCw,
  Search,
  Palette,
  Usb,
  Wifi,
} from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
}

const THEMES: { id: AppTheme; label: string; dot: string }[] = [
  { id: 'obsidian', label: 'Obsidian', dot: 'bg-cyan-400' },
  { id: 'aurora', label: 'Aurora', dot: 'bg-emerald-400' },
  { id: 'carbon', label: 'Carbon', dot: 'bg-orange-400' },
];

export const Header: React.FC<HeaderProps> = ({ onOpenSettings }) => {
  const {
    theme,
    setTheme,
    systemStatus,
    toggleDemoMode,
    currentTime,
    weather,
    isLoadingWeather,
    refreshWeather,
    setCustomLocation,
    simulateVehicleEntry,
    simulateVehicleExit,
    connectWebSerial,
  } = useParking();

  const [isChangingLocation, setIsChangingLocation] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [locationError, setLocationError] = useState('');

  const timeString = currentTime.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  const dateString = currentTime.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  const dayString = currentTime.toLocaleDateString([], { weekday: 'long' });

  const getWeatherIcon = (iconName?: string) => {
    switch (iconName) {
      case 'sun':
        return <Sun className="w-5 h-5 text-amber-400 animate-spin-slow" />;
      case 'cloud-sun':
        return <CloudSun className="w-5 h-5 text-amber-300" />;
      case 'cloud-rain':
        return <CloudRain className="w-5 h-5 text-blue-400" />;
      case 'cloud-fog':
        return <CloudFog className="w-5 h-5 text-slate-400" />;
      case 'snowflake':
        return <Snowflake className="w-5 h-5 text-cyan-300" />;
      case 'cloud-lightning':
        return <CloudLightning className="w-5 h-5 text-purple-400" />;
      default:
        return <Cloud className="w-5 h-5 text-slate-300" />;
    }
  };

  const handleLocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityInput.trim()) return;
    setLocationError('');
    const success = await setCustomLocation(cityInput.trim());
    if (success) {
      setIsChangingLocation(false);
      setCityInput('');
    } else {
      setLocationError('City not found.');
    }
  };

  return (
    <header className="sticky top-0 z-40 glass-panel border-x-0 border-t-0 px-4 lg:px-6 py-3">
      {/* Status Strip */}
      {systemStatus.isDemoMode ? (
        <div className="mb-2.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/25 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="font-semibold tracking-wide text-amber-300">SIMULATION MODE</span>
            <span className="hidden md:inline text-slate-400">
              Live cartoon demo active — switch Demo off to pair a real ESP32 via Bridge, Wi-Fi, WebSocket, or USB.
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={simulateVehicleEntry}
              className="px-2.5 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 rounded-lg flex items-center space-x-1 transition font-medium"
            >
              <LogIn className="w-3 h-3" />
              <span>Park Car</span>
            </button>
            <button
              onClick={simulateVehicleExit}
              className="px-2.5 py-1 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 rounded-lg flex items-center space-x-1 transition font-medium"
            >
              <LogOut className="w-3 h-3" />
              <span>Exit Car</span>
            </button>
          </div>
        </div>
      ) : !systemStatus.isConnected ? (
        <div className="mb-2.5 px-3 py-1.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span className="font-bold tracking-wide text-rose-300">
              ESP32 LISTENING ({systemStatus.transportMode.toUpperCase()})
            </span>
            <span className="hidden md:inline text-slate-400">
              Waiting for packets on {systemStatus.transportMode === 'websocket' ? systemStatus.wsEndpoint : systemStatus.apiEndpoint}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            {systemStatus.serialSupported && (
              <button
                onClick={connectWebSerial}
                className="px-2.5 py-1 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/35 rounded-lg flex items-center space-x-1 transition font-medium"
              >
                <Usb className="w-3 h-3" />
                <span>Connect USB</span>
              </button>
            )}
            <button
              onClick={onOpenSettings}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg font-semibold text-white transition"
            >
              Configure ESP32
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-2.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-200">
          <div className="flex items-center space-x-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold tracking-wide text-emerald-300">
              ESP32 LIVE ({systemStatus.transportMode.toUpperCase()})
            </span>
            <span className="hidden md:inline text-slate-400">
              Streaming real hardware telemetry ({systemStatus.wifiSsid})
            </span>
          </div>
          <span className="text-emerald-300 font-mono flex items-center space-x-1.5">
            <Wifi className="w-3.5 h-3.5" />
            <span>{systemStatus.serialConnected ? 'USB-COM' : systemStatus.ipAddress}</span>
          </span>
        </div>
      )}

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Brand Logo */}
        <div className="flex items-center space-x-3">
          <div className="relative p-2.5 bg-gradient-to-br from-cyan-500/20 to-indigo-600/25 border border-cyan-400/35 rounded-2xl shadow-lg shadow-cyan-500/10">
            <Car className="w-7 h-7 text-cyan-300" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-slate-950 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl lg:text-2xl font-bold tracking-tight bg-gradient-to-r from-white via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
                SMART PARK 360
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 rounded-full">
                ESP32 Pro v4.0
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Intelligent Bay Telemetry • Multi-Transport Hardware Bridge
            </p>
          </div>
        </div>

        {/* Center Clock */}
        <div className="flex items-center space-x-3 inset-surface rounded-xl px-4 py-2 text-slate-200 w-fit">
          <div className="p-1.5 bg-cyan-500/10 rounded-lg text-cyan-400">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm lg:text-base font-bold font-mono tracking-widest text-cyan-300">
              {timeString}
            </div>
            <div className="text-[11px] text-slate-400 font-medium flex items-center space-x-1">
              <Calendar className="w-3 h-3 text-slate-400" />
              <span>
                {dayString}, {dateString}
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls: Weather, Theme Switcher, Demo Toggle, Settings */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Weather Pill */}
          <div className="inset-surface rounded-xl px-3 py-1.5 flex items-center space-x-3 text-xs">
            <div className="relative">
              {isChangingLocation ? (
                <form onSubmit={handleLocationSubmit} className="flex items-center space-x-1">
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="City..."
                    className="w-24 px-2 py-1 bg-slate-950 border border-cyan-500/50 rounded text-xs text-white focus:outline-none"
                    autoFocus
                  />
                  <button type="submit" className="p-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded">
                    <Search className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsChangingLocation(false)}
                    className="text-slate-400 hover:text-white text-xs px-1"
                  >
                    ✕
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setIsChangingLocation(true)}
                  className="flex items-center space-x-1.5 text-slate-300 hover:text-cyan-300 transition"
                  title="Change city location"
                >
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="font-semibold max-w-[110px] truncate">
                    {weather?.locationName || 'Detecting...'}
                  </span>
                </button>
              )}
              {locationError && (
                <span className="absolute left-0 top-full mt-1 text-[10px] text-rose-400 bg-slate-950 px-1.5 py-0.5 border border-rose-500/30 rounded">
                  {locationError}
                </span>
              )}
            </div>

            <div className="h-4 w-px bg-white/10" />

            {isLoadingWeather ? (
              <div className="flex items-center space-x-1.5 text-slate-400">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                <span>...</span>
              </div>
            ) : weather ? (
              <div className="flex items-center space-x-2">
                {getWeatherIcon(weather.icon)}
                <div>
                  <div className="font-bold text-slate-200">{weather.temperature}°C</div>
                  <div className="text-[10px] text-slate-400">{weather.condition}</div>
                </div>
                <button
                  onClick={refreshWeather}
                  className="p-1 text-slate-400 hover:text-cyan-300 transition"
                  title="Refresh weather"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              </div>
            ) : null}
          </div>

          {/* Theme Switcher */}
          <div className="inset-surface rounded-xl p-1 flex items-center space-x-1 text-xs" title="Switch Dashboard Theme">
            <Palette className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`px-2 py-1 rounded-lg flex items-center space-x-1.5 font-medium transition ${
                  theme === t.id
                    ? 'bg-white/10 text-white border border-white/15'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${t.dot}`} />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>

          {/* Demo / Hardware Mode Switch */}
          <div className="inset-surface rounded-xl px-3 py-2 flex items-center space-x-2 text-xs">
            <span className="text-slate-400 font-medium">
              {systemStatus.isDemoMode ? 'Demo' : 'Hardware'}
            </span>
            <button
              onClick={() => toggleDemoMode()}
              className={`relative inline-flex h-5 w-10 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                systemStatus.isDemoMode ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              title="Toggle between Demo Simulation and Live ESP32 Hardware"
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${
                  systemStatus.isDemoMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            className="p-2.5 inset-surface hover:border-cyan-400/40 rounded-xl text-slate-300 hover:text-cyan-300 transition"
            title="ESP32 Hardware & Transport Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
