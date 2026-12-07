import React from 'react';
import { useParking } from '../context/ParkingContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { BarChart3, TrendingUp, Car, Calendar, Sparkles } from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const { slots, systemStatus } = useParking();

  const availableCount = slots.filter((s) => s.status === 'available').length;
  const occupiedCount = slots.filter((s) => s.status === 'occupied').length;
  const reservedCount = slots.filter((s) => s.status === 'reserved').length;
  const offlineCount = slots.filter((s) => s.status === 'offline').length;

  const pieData = [
    { name: 'Available', value: availableCount, color: '#10B981' },
    { name: 'Occupied', value: occupiedCount, color: '#F43F5E' },
    { name: 'Reserved', value: reservedCount, color: '#F59E0B' },
    { name: 'Offline', value: offlineCount, color: '#64748B' },
  ].filter((d) => d.value > 0);

  const hourlyData = [
    { hour: '06 AM', occupancy: 15, entries: 4, exits: 1 },
    { hour: '08 AM', occupancy: 45, entries: 12, exits: 2 },
    { hour: '10 AM', occupancy: 78, entries: 18, exits: 5 },
    { hour: '12 PM', occupancy: 92, entries: 14, exits: 9 },
    { hour: '02 PM', occupancy: 85, entries: 8, exits: 12 },
    { hour: '04 PM', occupancy: 60, entries: 6, exits: 16 },
    { hour: '06 PM', occupancy: 40, entries: 5, exits: 15 },
    { hour: '08 PM', occupancy: 25, entries: 2, exits: 8 },
  ];

  const dailyTrendData = [
    { day: 'Mon', avgOccupancy: 68 },
    { day: 'Tue', avgOccupancy: 74 },
    { day: 'Wed', avgOccupancy: 82 },
    { day: 'Thu', avgOccupancy: 79 },
    { day: 'Fri', avgOccupancy: 88 },
    { day: 'Sat', avgOccupancy: 55 },
    { day: 'Sun', avgOccupancy: 38 },
  ];

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <span>Parking Analytics & Utilization</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Live bay distribution combined with hourly peak trends and gate throughput.
          </p>
        </div>

        {systemStatus.isDemoMode && (
          <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Historical curve uses simulated baseline</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-medium">Peak Demand</div>
          <div className="text-2xl font-black text-cyan-300 mt-1 font-mono">12:00 PM</div>
          <div className="text-[11px] text-slate-500 mt-1">92% max bay load</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-medium">Avg Dwell Time</div>
          <div className="text-2xl font-black text-indigo-300 mt-1 font-mono">42 mins</div>
          <div className="text-[11px] text-slate-500 mt-1">Optimal turnover rate</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-medium">Weekly Throughput</div>
          <div className="text-2xl font-black text-emerald-300 mt-1 font-mono">1,770 Cars</div>
          <div className="text-[11px] text-slate-500 mt-1">+14% vs previous week</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 font-medium">Sensor Reliability</div>
          <div className="text-2xl font-black text-rose-300 mt-1 font-mono">99.8%</div>
          <div className="text-[11px] text-slate-500 mt-1">Median echo filtering</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                <span>Hourly Occupancy Trend (%)</span>
              </h3>
              <p className="text-xs text-slate-400">Bay fill rate throughout the day</p>
            </div>
            <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/30">
              24h Cycle
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorOccupancy" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.75} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="hour" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="occupancy" stroke="#22D3EE" strokeWidth={3} fillOpacity={1} fill="url(#colorOccupancy)" name="Occupancy %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex flex-col space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white">Live Bay Allocation</h3>
            <p className="text-xs text-slate-400">Real-time bay state distribution</p>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={5} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#0F172A" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Car className="w-4 h-4 text-emerald-400" />
              <span>Gate Entry vs Exit Flow</span>
            </h3>
            <p className="text-xs text-slate-400">Hourly arrivals & departures</p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="hour" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Bar dataKey="entries" fill="#10B981" name="Entries" radius={[4, 4, 0, 0]} />
                <Bar dataKey="exits" fill="#F43F5E" name="Exits" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              <span>Weekly Occupancy Trend</span>
            </h3>
            <p className="text-xs text-slate-400">Average daily lot utilization</p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Bar dataKey="avgOccupancy" fill="#6366F1" name="Avg Occupancy %" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
