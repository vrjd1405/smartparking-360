import React, { useState } from 'react';
import { useParking } from '../context/ParkingContext';
import type { ParkingSlot, SlotStatus } from '../types/parking';
import { CartoonVehicle, ReservedConeIcon } from './CartoonVehicle';
import {
  ParkingSquare,
  Zap,
  Clock,
  Search,
  ChevronRight,
  WifiOff,
  Info,
  LayoutGrid,
  Map as MapIcon,
  Accessibility,
  BatteryCharging,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface ParkingMapProps {
  onSelectSlot: (slot: ParkingSlot) => void;
}

const formatDurationShort = (seconds?: number) => {
  if (!seconds) return '0m';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${seconds % 60}s`;
};

export const ParkingMap: React.FC<ParkingMapProps> = ({ onSelectSlot }) => {
  const { slots } = useParking();
  const [viewMode, setViewMode] = useState<'floorplan' | 'cards'>('floorplan');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterFloor, setFilterFloor] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredSlots = slots.filter((slot) => {
    const matchesStatus = filterStatus === 'all' || slot.status === filterStatus;
    const matchesFloor = filterFloor === 'all' || slot.floor === filterFloor;
    const matchesSearch =
      slot.slotNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slot.zone.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (slot.reservedBy && slot.reservedBy.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesFloor && matchesSearch;
  });

  const getStatusBadge = (status: SlotStatus) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>FREE</span>
          </span>
        );
      case 'occupied':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/35">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            <span>OCCUPIED</span>
          </span>
        );
      case 'reserved':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>RESERVED</span>
          </span>
        );
      case 'offline':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            <span>OFFLINE</span>
          </span>
        );
    }
  };

  const renderParkingStall = (slot: ParkingSlot, facing: 'up' | 'down' = 'up') => {
    const isOccupied = slot.status === 'occupied';
    const isAvailable = slot.status === 'available';
    const isReserved = slot.status === 'reserved';
    const isOffline = slot.status === 'offline';

    const stallBorder = isAvailable
      ? 'border-emerald-500/45 hover:border-emerald-400 shadow-[inset_0_0_24px_rgba(16,185,129,0.08)]'
      : isOccupied
      ? 'border-rose-500/45 hover:border-rose-400 shadow-[inset_0_0_24px_rgba(244,63,94,0.1)]'
      : isReserved
      ? 'border-amber-500/45 hover:border-amber-400 shadow-[inset_0_0_24px_rgba(245,158,11,0.08)]'
      : 'border-slate-800 opacity-65';

    const ledColor = isAvailable
      ? 'bg-emerald-400 shadow-[0_0_12px_#34d399]'
      : isOccupied
      ? 'bg-rose-500 shadow-[0_0_12px_#f43f5e]'
      : isReserved
      ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]'
      : 'bg-slate-600';

    return (
      <button
        key={slot.id}
        type="button"
        onClick={() => onSelectSlot(slot)}
        className={`group relative rounded-2xl border-2 p-2.5 h-52 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 cursor-pointer text-left overflow-hidden ${stallBorder}`}
        style={{ background: 'var(--bg-asphalt)' }}
      >
        {/* Painted asphalt stall stripes */}
        <div
          className="absolute inset-x-2 top-1.5 h-1 rounded-full opacity-50"
          style={{ background: 'var(--lane-line)' }}
        />

        {/* Top Stall Header: Slot ID + Overhead LED Sensor Puck */}
        <div className="relative z-10 flex items-center justify-between pt-1">
          <div className="flex items-center space-x-1.5">
            <span className="font-mono font-bold text-xs tracking-wider text-white bg-slate-900/90 px-2 py-0.5 rounded-md border border-slate-700/70">
              {slot.slotNumber}
            </span>
            {slot.vehicleType === 'ev' && (
              <span title="EV Charging Bay" className="p-1 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                <BatteryCharging className="w-3 h-3" />
              </span>
            )}
            {slot.vehicleType === 'handicap' && (
              <span title="Accessible Bay" className="p-1 rounded-md bg-sky-500/15 text-sky-300 border border-sky-500/30">
                <Accessibility className="w-3 h-3" />
              </span>
            )}
          </div>

          {/* Overhead Ultrasonic Sensor LED Indicator */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] font-mono text-slate-400">{slot.sensorDistanceCm}cm</span>
            <span className={`w-2.5 h-2.5 rounded-full ${ledColor}`} />
          </div>
        </div>

        {/* Center Asphalt Bay with Cartoon Vehicle or Open Marking */}
        <div className="relative flex-1 flex items-center justify-center my-1">
          {/* Subtle wheel-stop bumper */}
          <div
            className={`absolute ${facing === 'up' ? 'top-1' : 'bottom-1'} w-14 h-1.5 rounded-full bg-amber-400/35 border border-amber-300/30`}
          />

          {isOccupied && (
            <div className="relative flex flex-col items-center animate-car-park">
              <CartoonVehicle
                type={slot.vehicleType}
                color={slot.vehicleColor}
                size="md"
                facing={facing}
              />
            </div>
          )}

          {isAvailable && (
            <div className="flex flex-col items-center justify-center space-y-1.5">
              <div className="relative flex items-center justify-center">
                <span className="absolute w-12 h-12 rounded-full border border-emerald-400/40 animate-sonar" />
                <div className="w-11 h-11 rounded-full border-2 border-dashed border-emerald-400/60 bg-emerald-500/10 flex items-center justify-center">
                  <span className="font-display font-bold text-xs text-emerald-300">P</span>
                </div>
              </div>
              <span className="text-[10px] font-mono font-semibold tracking-widest text-emerald-400/90">
                OPEN BAY
              </span>
            </div>
          )}

          {isReserved && (
            <div className="flex flex-col items-center space-y-1">
              <ReservedConeIcon className="w-12 h-12" />
              <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full max-w-[115px] truncate">
                {slot.reservedBy || 'RESERVED'}
              </span>
            </div>
          )}

          {isOffline && (
            <div className="flex flex-col items-center space-y-1 text-slate-500">
              <WifiOff className="w-8 h-8" />
              <span className="text-[10px] font-mono">NO SIGNAL</span>
            </div>
          )}
        </div>

        {/* Bottom Telemetry Strip */}
        <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-400 border-t border-white/5 pt-1.5">
          <span className="font-mono">
            {isOccupied ? `⏱ ${formatDurationShort(slot.parkedTimeSeconds)}` : slot.zone}
          </span>
          <span className="text-cyan-400 opacity-80 group-hover:opacity-100 flex items-center font-medium">
            Inspect <ChevronRight className="w-3 h-3" />
          </span>
        </div>
      </button>
    );
  };

  const renderLevelFloorplan = (levelName: string, levelSlots: ParkingSlot[]) => {
    const half = Math.ceil(levelSlots.length / 2);
    const topRow = levelSlots.slice(0, half);
    const bottomRow = levelSlots.slice(half);
    const freeInLevel = levelSlots.filter((s) => s.status === 'available').length;

    return (
      <div key={levelName} className="glass-card rounded-3xl p-4 sm:p-5 space-y-3">
        {/* Level Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-display font-bold text-xs">
              {levelName}
            </span>
            <span className="text-xs text-slate-400">
              {Array.from(new Set(levelSlots.map((s) => s.zone))).join(' • ')}
            </span>
          </div>
          <div className="flex items-center space-x-3 text-xs font-mono">
            <span className="text-emerald-400 font-semibold">{freeInLevel} Open</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-400">{levelSlots.length} Bays</span>
          </div>
        </div>

        {/* Top Parking Row (cars nose-in facing up) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {topRow.map((slot) => renderParkingStall(slot, 'up'))}
        </div>

        {/* Central Asphalt Driving Aisle */}
        {bottomRow.length > 0 && (
          <div
            className="relative rounded-2xl border border-white/10 py-3 px-4 flex items-center justify-between overflow-hidden"
            style={{ background: 'var(--bg-road)' }}
          >
            {/* Dashed yellow road center line */}
            <div
              className="absolute inset-x-10 top-1/2 -translate-y-1/2 h-0.5 border-t-2 border-dashed"
              style={{ borderColor: 'var(--road-dash)' }}
            />
            <div className="relative z-10 flex items-center space-x-1.5 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold text-emerald-300">
              <ArrowRight className="w-3.5 h-3.5" />
              <span>DRIVE IN</span>
            </div>
            <span className="relative z-10 px-3 py-0.5 rounded-full text-[10px] font-mono tracking-widest uppercase bg-slate-950/90 text-slate-400 border border-slate-800">
              Main Driving Lane • {levelName}
            </span>
            <div className="relative z-10 flex items-center space-x-1.5 bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold text-rose-300">
              <span>EXIT</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
          </div>
        )}

        {/* Bottom Parking Row (cars facing down into bottom stalls) */}
        {bottomRow.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {bottomRow.map((slot) => renderParkingStall(slot, 'down'))}
          </div>
        )}
      </div>
    );
  };

  const level1Slots = filteredSlots.filter((s) => s.floor === 'Level 1');
  const level2Slots = filteredSlots.filter((s) => s.floor === 'Level 2');

  return (
    <div className="space-y-4">
      {/* Header Bar & Control Panel */}
      <div className="glass-card rounded-2xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <ParkingSquare className="w-5 h-5 text-cyan-400" />
            <span>Interactive Live Parking Floorplan</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Top-down cartoon bay visualization with live HC-SR04 ultrasonic sensor beams. Click any bay to inspect or override.
          </p>
        </div>

        {/* Filters, Search & View Mode Switch */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center space-x-1 inset-surface rounded-xl p-1 text-xs">
            <button
              onClick={() => setViewMode('floorplan')}
              className={`px-2.5 py-1 rounded-lg font-semibold flex items-center space-x-1.5 transition ${
                viewMode === 'floorplan'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Lot View</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-2.5 py-1 rounded-lg font-semibold flex items-center space-x-1.5 transition ${
                viewMode === 'cards'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bay..."
              className="pl-8 pr-3 py-1.5 inset-surface rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400 w-32 sm:w-40"
            />
          </div>

          {/* Floor filter */}
          <div className="flex items-center space-x-1 inset-surface rounded-xl p-1 text-xs">
            {(['all', 'Level 1', 'Level 2'] as const).map((floor) => (
              <button
                key={floor}
                onClick={() => setFilterFloor(floor)}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  filterFloor === floor
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {floor === 'all' ? 'All' : floor === 'Level 1' ? 'L1' : 'L2'}
              </button>
            ))}
          </div>

          {/* Status filter */}
          <div className="flex items-center space-x-1 inset-surface rounded-xl p-1 text-xs">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                filterStatus === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({slots.length})
            </button>
            <button
              onClick={() => setFilterStatus('available')}
              className={`px-2 py-1 rounded-lg font-medium transition ${
                filterStatus === 'available'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-emerald-400'
              }`}
            >
              Free
            </button>
            <button
              onClick={() => setFilterStatus('occupied')}
              className={`px-2 py-1 rounded-lg font-medium transition ${
                filterStatus === 'occupied'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              Parked
            </button>
            <button
              onClick={() => setFilterStatus('reserved')}
              className={`px-2 py-1 rounded-lg font-medium transition ${
                filterStatus === 'reserved'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-amber-400'
              }`}
            >
              Reserved
            </button>
          </div>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="flex items-center justify-between px-4 py-2 inset-surface rounded-xl text-xs text-slate-400 flex-wrap gap-2">
        <div className="flex items-center flex-wrap gap-4">
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="text-slate-300 font-medium">Available Bay</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
            <span className="text-slate-300 font-medium">Vehicle Parked (Cartoon View)</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
            <span className="text-slate-300 font-medium">Reserved (Cone)</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span className="text-slate-400 font-medium">Sensor Offline</span>
          </span>
        </div>

        <span className="text-[11px] text-slate-500 font-mono">
          Threshold: &lt; 35 cm = Occupied
        </span>
      </div>

      {/* Floorplan Mode */}
      {viewMode === 'floorplan' && filteredSlots.length > 0 && (
        <div className="space-y-5">
          {level1Slots.length > 0 && renderLevelFloorplan('Level 1', level1Slots)}
          {level2Slots.length > 0 && renderLevelFloorplan('Level 2', level2Slots)}
        </div>
      )}

      {/* Detailed Cards Grid Mode */}
      {viewMode === 'cards' && filteredSlots.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredSlots.map((slot) => (
            <div
              key={slot.id}
              onClick={() => onSelectSlot(slot)}
              className="glass-card rounded-2xl p-4 cursor-pointer hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-base font-bold tracking-wider font-mono text-white">
                    {slot.slotNumber}
                  </span>
                  <span className="text-[10px] text-slate-400 inset-surface px-1.5 py-0.5 rounded">
                    {slot.floor === 'Level 1' ? 'L1' : 'L2'} • {slot.zone}
                  </span>
                </div>
                {getStatusBadge(slot.status)}
              </div>

              <div
                className="my-3 h-36 rounded-xl border border-white/10 flex flex-col items-center justify-center relative overflow-hidden"
                style={{ background: 'var(--bg-asphalt)' }}
              >
                <div className="absolute top-2 right-2 text-[10px] font-mono text-slate-400 flex items-center space-x-1">
                  <Zap className="w-3 h-3 text-cyan-400" />
                  <span>{slot.sensorDistanceCm} cm</span>
                </div>

                {slot.status === 'occupied' ? (
                  <div className="animate-car-park">
                    <CartoonVehicle type={slot.vehicleType} color={slot.vehicleColor} size="md" />
                  </div>
                ) : slot.status === 'available' ? (
                  <div className="flex flex-col items-center space-y-1">
                    <div className="w-11 h-11 rounded-full border-2 border-dashed border-emerald-400/60 flex items-center justify-center text-emerald-300 font-bold font-mono text-xs">
                      FREE
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-400">READY TO PARK</span>
                  </div>
                ) : slot.status === 'reserved' ? (
                  <div className="flex flex-col items-center space-y-1">
                    <ReservedConeIcon className="w-11 h-11" />
                    <span className="text-[10px] font-semibold text-amber-300">{slot.reservedBy || 'RESERVED'}</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center space-y-1 text-slate-500">
                    <WifiOff className="w-8 h-8" />
                    <span className="text-[10px] font-semibold">NO SIGNAL</span>
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-white/5 pt-2">
                <span className="flex items-center space-x-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span>{slot.status === 'occupied' ? formatDurationShort(slot.parkedTimeSeconds) : slot.lastUpdated}</span>
                </span>
                <span className="text-cyan-400 font-medium flex items-center">
                  <span>Details</span>
                  <ChevronRight className="w-3 h-3 ml-0.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredSlots.length === 0 && (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Info className="w-10 h-10 text-cyan-400 mx-auto" />
          <h3 className="text-base font-bold text-white">No parking slots matched your filter</h3>
          <p className="text-xs max-w-sm mx-auto">
            Try clearing your search query or selecting All Floors / All Statuses.
          </p>
        </div>
      )}
    </div>
  );
};
