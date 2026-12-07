import React from 'react';
import { useParking } from '../context/ParkingContext';
import { CloudSun, Thermometer, Wind, Droplets, MapPin, RefreshCw, Zap, Leaf } from 'lucide-react';

export const EnvironmentView: React.FC = () => {
  const { weather, isLoadingWeather, refreshWeather, slots } = useParking();

  const level1Occupied = slots.filter((s) => s.floor === 'Level 1' && s.status === 'occupied').length;
  const level2Occupied = slots.filter((s) => s.floor === 'Level 2' && s.status === 'occupied').length;
  const l1LightPct = Math.min(100, 40 + level1Occupied * 10);
  const l2LightPct = Math.min(100, 40 + level2Occupied * 10);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <CloudSun className="w-5 h-5 text-amber-400" />
            <span>Smart Facility Environment & Lighting</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Live Open-Meteo weather telemetry paired with occupancy-adaptive LED lighting.
          </p>
        </div>

        <button
          onClick={refreshWeather}
          className="px-3 py-1.5 inset-surface hover:border-cyan-400/40 rounded-xl text-xs text-cyan-300 flex items-center space-x-2 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeather ? 'animate-spin' : ''}`} />
          <span>Refresh Weather</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <MapPin className="w-5 h-5 text-cyan-400" />
              <div>
                <h3 className="text-xl font-black text-white">{weather?.locationName || 'Detecting Location...'}</h3>
                <span className="text-xs text-slate-400">Live Microclimate Station</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-4xl font-black text-amber-300 font-mono">{weather?.temperature ?? '--'}°C</span>
              <span className="text-xs text-slate-400 block mt-0.5">Feels like {weather?.feelsLike ?? '--'}°C</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="inset-surface p-3.5 rounded-2xl">
              <span className="text-slate-400 text-[11px] flex items-center space-x-1">
                <Thermometer className="w-3.5 h-3.5 text-rose-400" />
                <span>Condition</span>
              </span>
              <span className="font-bold text-sm text-white block mt-1">{weather?.condition ?? 'Loading'}</span>
            </div>

            <div className="inset-surface p-3.5 rounded-2xl">
              <span className="text-slate-400 text-[11px] flex items-center space-x-1">
                <Droplets className="w-3.5 h-3.5 text-blue-400" />
                <span>Humidity</span>
              </span>
              <span className="font-bold text-sm text-blue-300 block mt-1">{weather?.humidity ?? '--'}%</span>
            </div>

            <div className="inset-surface p-3.5 rounded-2xl">
              <span className="text-slate-400 text-[11px] flex items-center space-x-1">
                <Wind className="w-3.5 h-3.5 text-cyan-400" />
                <span>Wind Speed</span>
              </span>
              <span className="font-bold text-sm text-cyan-300 block mt-1">{weather?.windSpeed ?? '--'} km/h</span>
            </div>

            <div className="inset-surface p-3.5 rounded-2xl">
              <span className="text-slate-400 text-[11px] flex items-center space-x-1">
                <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                <span>Air Quality</span>
              </span>
              <span className="font-bold text-sm text-emerald-400 block mt-1">32 AQI (Good)</span>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>Adaptive Smart Lighting</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 inset-surface rounded-xl flex items-center justify-between">
              <span className="text-slate-300">Level 1 LED Dimmer</span>
              <span className="font-bold text-emerald-400 font-mono">{l1LightPct}% PWM</span>
            </div>

            <div className="p-3 inset-surface rounded-xl flex items-center justify-between">
              <span className="text-slate-300">Level 2 LED Dimmer</span>
              <span className="font-bold text-emerald-400 font-mono">{l2LightPct}% PWM</span>
            </div>

            <div className="p-3 inset-surface rounded-xl flex items-center justify-between">
              <span className="text-slate-300">Exhaust Ventilation</span>
              <span className="font-bold text-cyan-300">AUTO ({level1Occupied + level2Occupied > 5 ? 'Medium' : 'Eco'})</span>
            </div>

            <div className="p-3 inset-surface rounded-xl flex items-center justify-between">
              <span className="text-slate-300">CO2 Sensor PPM</span>
              <span className="font-bold font-mono text-slate-200">{390 + (level1Occupied + level2Occupied) * 8} PPM</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
