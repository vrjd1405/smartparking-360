import React, { useState } from 'react';
import type { ParkingSlot, VehicleType } from '../types/parking';
import { useParking } from '../context/ParkingContext';
import { CartoonVehicle, ReservedConeIcon } from './CartoonVehicle';
import { X, Car, Zap, ShieldCheck, Bookmark, CheckCircle2 } from 'lucide-react';

interface SlotDetailModalProps {
  slot: ParkingSlot | null;
  onClose: () => void;
}

const VEHICLE_OPTIONS: { id: VehicleType; label: string }[] = [
  { id: 'car', label: 'Sedan' },
  { id: 'ev', label: 'EV' },
  { id: 'compact', label: 'Compact' },
  { id: 'suv', label: 'SUV' },
  { id: 'scooter', label: 'Scooter' },
];

export const SlotDetailModal: React.FC<SlotDetailModalProps> = ({ slot, onClose }) => {
  const { updateSlotStatus, reserveSlot, clearReservation } = useParking();
  const [reservedNameInput, setReservedNameInput] = useState('');
  const [isReserving, setIsReserving] = useState(false);

  if (!slot) return null;

  const handleReserveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reservedNameInput.trim()) return;
    reserveSlot(slot.id, reservedNameInput.trim());
    setIsReserving(false);
    setReservedNameInput('');
  };

  const formatParkedTime = (seconds?: number) => {
    if (seconds === undefined) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const hrs = Math.floor(mins / 60);
    if (hrs > 0) return `${hrs}h ${mins % 60}m`;
    return `${mins}m ${seconds % 60}s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md glass-panel rounded-3xl p-6 relative overflow-hidden space-y-5">
        {/* Top Glow Bar */}
        <div
          className={`absolute top-0 left-0 right-0 h-1.5 ${
            slot.status === 'available'
              ? 'bg-emerald-400 shadow-[0_0_15px_#34d399]'
              : slot.status === 'occupied'
              ? 'bg-rose-500 shadow-[0_0_15px_#f43f5e]'
              : slot.status === 'reserved'
              ? 'bg-amber-400 shadow-[0_0_15px_#fbbf24]'
              : 'bg-slate-600'
          }`}
        />

        {/* Modal Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 inset-surface rounded-2xl">
              <Car className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-2xl font-bold tracking-wide text-white font-mono">{slot.slotNumber}</h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/10 text-slate-300 border border-white/10">
                  {slot.floor} • {slot.zone}
                </span>
              </div>
              <p className="text-xs text-slate-400">HC-SR04 Ultrasonic Sensor Node #{slot.id}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white inset-surface rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Cartoon Bay Preview Stage */}
        <div
          className="rounded-2xl border border-white/10 p-4 flex items-center justify-between"
          style={{ background: 'var(--bg-asphalt)' }}
        >
          <div className="space-y-1">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Live Bay Visual</span>
            <div
              className={`text-base font-bold capitalize ${
                slot.status === 'available'
                  ? 'text-emerald-400'
                  : slot.status === 'occupied'
                  ? 'text-rose-400'
                  : slot.status === 'reserved'
                  ? 'text-amber-400'
                  : 'text-slate-400'
              }`}
            >
              {slot.status === 'occupied' ? 'Vehicle Parked' : slot.status}
            </div>
            {slot.status === 'occupied' && (
              <div className="flex flex-wrap gap-1 pt-1">
                {VEHICLE_OPTIONS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => updateSlotStatus(slot.id, 'occupied', slot.sensorDistanceCm, v.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition ${
                      slot.vehicleType === v.id
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="w-24 h-24 rounded-xl bg-black/30 border border-white/10 flex items-center justify-center">
            {slot.status === 'occupied' ? (
              <CartoonVehicle type={slot.vehicleType} color={slot.vehicleColor} size="sm" />
            ) : slot.status === 'reserved' ? (
              <ReservedConeIcon className="w-12 h-12" />
            ) : (
              <div className="w-11 h-11 rounded-full border-2 border-dashed border-emerald-400/60 flex items-center justify-center text-emerald-300 font-mono text-xs font-bold">
                OPEN
              </div>
            )}
          </div>
        </div>

        {/* Telemetry Cards */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="inset-surface p-3 rounded-2xl space-y-1">
            <span className="text-slate-400 text-[11px] flex items-center space-x-1">
              <Zap className="w-3 h-3 text-cyan-400" />
              <span>Ultrasonic Distance</span>
            </span>
            <span className="font-bold text-sm font-mono text-cyan-300 block">{slot.sensorDistanceCm} cm</span>
          </div>

          <div className="inset-surface p-3 rounded-2xl space-y-1">
            <span className="text-slate-400 text-[11px] block">Parked Duration</span>
            <span className="font-bold text-sm text-slate-200 font-mono block">
              {slot.status === 'occupied' ? formatParkedTime(slot.parkedTimeSeconds) : 'N/A'}
            </span>
          </div>

          <div className="inset-surface p-3 rounded-2xl space-y-1">
            <span className="text-slate-400 text-[11px] block">Sensor Health</span>
            <span className="font-bold text-sm text-emerald-400 flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{slot.sensorStatus.toUpperCase()}</span>
            </span>
          </div>

          <div className="inset-surface p-3 rounded-2xl space-y-1">
            <span className="text-slate-400 text-[11px] block">Last Ping</span>
            <span className="font-bold text-sm text-slate-200 font-mono block">{slot.lastUpdated}</span>
          </div>
        </div>

        {slot.reservedBy && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-300 flex items-center justify-between">
            <div>
              <span className="font-semibold block">Reserved for:</span>
              <span className="font-bold text-amber-200">{slot.reservedBy}</span>
            </div>
            <button
              onClick={() => clearReservation(slot.id)}
              className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 rounded-xl transition text-[11px]"
            >
              Cancel Reservation
            </button>
          </div>
        )}

        {isReserving ? (
          <form onSubmit={handleReserveSubmit} className="p-4 inset-surface border border-cyan-500/40 rounded-2xl space-y-3">
            <h4 className="text-xs font-bold text-cyan-300">Reserve Slot {slot.slotNumber}</h4>
            <input
              type="text"
              value={reservedNameInput}
              onChange={(e) => setReservedNameInput(e.target.value)}
              placeholder="Enter User / License / Tag ID..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              autoFocus
            />
            <div className="flex space-x-2">
              <button
                type="submit"
                className="flex-1 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs transition"
              >
                Confirm Reservation
              </button>
              <button
                type="button"
                onClick={() => setIsReserving(false)}
                className="px-3 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs hover:bg-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-2 pt-2 border-t border-white/10">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Bay Controls</h4>
            <div className="grid grid-cols-2 gap-2">
              {slot.status === 'available' ? (
                <button
                  onClick={() => updateSlotStatus(slot.id, 'occupied', 12)}
                  className="py-2.5 px-3 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold rounded-xl text-xs transition flex items-center justify-center space-x-1.5"
                >
                  <Car className="w-4 h-4" />
                  <span>Park Vehicle</span>
                </button>
              ) : (
                <button
                  onClick={() => updateSlotStatus(slot.id, 'available', 185)}
                  className="py-2.5 px-3 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold rounded-xl text-xs transition flex items-center justify-center space-x-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Clear Bay</span>
                </button>
              )}

              {slot.status !== 'reserved' ? (
                <button
                  onClick={() => setIsReserving(true)}
                  className="py-2.5 px-3 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold rounded-xl text-xs transition flex items-center justify-center space-x-1.5"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>Reserve Bay</span>
                </button>
              ) : (
                <button
                  onClick={() => clearReservation(slot.id)}
                  className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold rounded-xl text-xs transition"
                >
                  Clear Reserve
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
