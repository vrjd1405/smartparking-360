import React, { useState } from 'react';
import { useParking } from '../context/ParkingContext';
import type { ESP32TransportMode } from '../types/parking';
import {
  X,
  Settings,
  Check,
  AlertCircle,
  RefreshCw,
  Link,
  Server,
  Usb,
  Radio,
  Wifi,
} from 'lucide-react';

interface ESP32ConfigModalProps {
  onClose: () => void;
}

const TRANSPORTS: { id: ESP32TransportMode; label: string; desc: string }[] = [
  { id: 'bridge', label: 'Dashboard Bridge (Recommended)', desc: 'ESP32 POSTs JSON to this server (/api/esp32/ingest). Zero CORS issues.' },
  { id: 'http', label: 'Direct ESP32 HTTP Poll', desc: 'Browser polls http://<ESP32_IP>/api/parking directly.' },
  { id: 'websocket', label: 'WebSocket Live Stream', desc: 'Sub-100ms push updates over ws://<ESP32_IP>:81.' },
  { id: 'serial', label: 'USB Cable (Web Serial)', desc: 'Plug ESP32 directly into PC USB port (Chrome/Edge, 115200 baud).' },
];

export const ESP32ConfigModal: React.FC<ESP32ConfigModalProps> = ({ onClose }) => {
  const {
    systemStatus,
    updateESP32Config,
    testESP32Connection,
    toggleDemoMode,
    connectWebSerial,
    disconnectWebSerial,
  } = useParking();

  const [transportMode, setTransportMode] = useState<ESP32TransportMode>(systemStatus.transportMode);
  const [apiEndpoint, setApiEndpoint] = useState(systemStatus.apiEndpoint);
  const [wsEndpoint, setWsEndpoint] = useState(systemStatus.wsEndpoint);
  const [wifiSsid, setWifiSsid] = useState(systemStatus.wifiSsid);
  const [thresholdCm, setThresholdCm] = useState(systemStatus.distanceThresholdCm);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateESP32Config({
      apiEndpoint,
      wsEndpoint,
      wifiSsid,
      distanceThresholdCm: thresholdCm,
      transportMode,
    });
    if (systemStatus.isDemoMode) {
      toggleDemoMode(false);
    }
    onClose();
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    updateESP32Config({ apiEndpoint, wsEndpoint, transportMode });
    const ok = await testESP32Connection();
    setIsTesting(false);
    if (ok) {
      setTestResult({ success: true, message: 'Bridge / ESP32 endpoint responded!' });
    } else {
      setTestResult({
        success: false,
        message: 'No response yet. Verify ESP32 Wi-Fi, IP address, and CORS headers.',
      });
    }
  };

  const handleSerialToggle = async () => {
    if (systemStatus.serialConnected) {
      await disconnectWebSerial();
    } else {
      const ok = await connectWebSerial();
      if (ok) onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-xl glass-panel rounded-3xl p-6 relative overflow-hidden space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Real ESP32 Hardware Integration</h3>
              <p className="text-xs text-slate-400">Choose how your ESP32 streams HC-SR04 sensor data</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white inset-surface rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Transport Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Transport Method
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TRANSPORTS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTransportMode(t.id)}
                className={`p-3 rounded-2xl border text-left transition ${
                  transportMode === t.id
                    ? 'bg-cyan-500/15 border-cyan-400/50 text-white'
                    : 'inset-surface text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-bold flex items-center space-x-1.5">
                  {t.id === 'serial' ? (
                    <Usb className="w-3.5 h-3.5 text-cyan-400" />
                  ) : t.id === 'websocket' ? (
                    <Radio className="w-3.5 h-3.5 text-indigo-400" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>{t.label}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {transportMode === 'serial' ? (
          <div className="p-4 inset-surface rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">Direct USB Web Serial (115200 baud)</div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Reads JSON lines printed by ESP32 via <code className="text-cyan-300">Serial.println(...)</code>. Works offline with zero Wi-Fi!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSerialToggle}
              disabled={!systemStatus.serialSupported}
              className="w-full py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white font-bold rounded-xl text-xs transition flex items-center justify-center space-x-2"
            >
              <Usb className="w-4 h-4" />
              <span>
                {!systemStatus.serialSupported
                  ? 'Web Serial requires Chrome or Edge'
                  : systemStatus.serialConnected
                  ? 'Disconnect USB ESP32'
                  : 'Select COM Port & Connect ESP32'}
              </span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                <Server className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {transportMode === 'bridge'
                    ? 'Dashboard Bridge State URL (ESP32 POSTs to /api/esp32/ingest)'
                    : 'ESP32 HTTP GET Endpoint URL'}
                </span>
              </label>
              <input
                type="text"
                value={apiEndpoint}
                onChange={(e) => setApiEndpoint(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-cyan-300 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                required
              />
            </div>

            {transportMode === 'websocket' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                  <Link className="w-3.5 h-3.5 text-indigo-400" />
                  <span>ESP32 WebSocket Endpoint URL</span>
                </label>
                <input
                  type="text"
                  value={wsEndpoint}
                  onChange={(e) => setWsEndpoint(e.target.value)}
                  placeholder="ws://192.168.1.120:81"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-indigo-300 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Wi-Fi SSID (for sketch)</label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Occupied Threshold (cm)</label>
                <input
                  type="number"
                  min={5}
                  max={150}
                  value={thresholdCm}
                  onChange={(e) => setThresholdCm(Number(e.target.value) || 35)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              </div>
            </div>

            {testResult && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium flex items-center space-x-2 ${
                  testResult.success
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                }`}
              >
                {testResult.success ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{testResult.message}</span>
              </div>
            )}

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={handleTest}
                disabled={isTesting}
                className="flex-1 py-2.5 px-4 inset-surface hover:bg-white/5 text-slate-200 font-semibold rounded-xl text-xs transition flex items-center justify-center space-x-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                <span>{isTesting ? 'Checking...' : 'Test Endpoint'}</span>
              </button>

              <button
                type="submit"
                className="flex-1 py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-cyan-600/20"
              >
                Save & Switch to Hardware
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
