import React, { useState } from 'react';
import { ParkingProvider, useParking } from './context/ParkingContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import type { NavTab } from './components/Sidebar';
import { MetricsOverview } from './components/MetricsOverview';
import { ParkingMap } from './components/ParkingMap';
import { LiveActivityFeed } from './components/LiveActivityFeed';
import { AnalyticsView } from './components/AnalyticsView';
import { LiveSensorsView } from './components/LiveSensorsView';
import { EntryExitView } from './components/EntryExitView';
import { EnvironmentView } from './components/EnvironmentView';
import { SystemView } from './components/SystemView';
import { SlotDetailModal } from './components/SlotDetailModal';
import { ESP32ConfigModal } from './components/ESP32ConfigModal';

const DashboardContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const { selectedSlot, setSelectedSlot } = useParking();

  return (
    <div className="min-h-screen app-backdrop text-slate-100 flex flex-col font-sans selection:bg-cyan-400 selection:text-slate-950">
      <Header onOpenSettings={() => setIsConfigModalOpen(true)} />

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto space-y-6 custom-scrollbar">
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in">
              <MetricsOverview />

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                  <ParkingMap onSelectSlot={(slot) => setSelectedSlot(slot)} />
                </div>
                <div className="xl:col-span-1">
                  <LiveActivityFeed />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="animate-fade-in">
              <ParkingMap onSelectSlot={(slot) => setSelectedSlot(slot)} />
            </div>
          )}

          {activeTab === 'sensors' && (
            <div className="animate-fade-in">
              <LiveSensorsView />
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="animate-fade-in">
              <AnalyticsView />
            </div>
          )}

          {activeTab === 'entry-exit' && (
            <div className="animate-fade-in">
              <EntryExitView />
            </div>
          )}

          {activeTab === 'environment' && (
            <div className="animate-fade-in">
              <EnvironmentView />
            </div>
          )}

          {activeTab === 'system' && (
            <div className="animate-fade-in">
              <SystemView />
            </div>
          )}
        </main>
      </div>

      {selectedSlot && (
        <SlotDetailModal slot={selectedSlot} onClose={() => setSelectedSlot(null)} />
      )}

      {isConfigModalOpen && (
        <ESP32ConfigModal onClose={() => setIsConfigModalOpen(false)} />
      )}
    </div>
  );
};

export default function App() {
  return (
    <ParkingProvider>
      <DashboardContent />
    </ParkingProvider>
  );
}
