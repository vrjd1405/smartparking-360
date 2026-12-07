import React, { useState } from 'react';
import { useParking } from '../context/ParkingContext';
import type { ESP32TransportMode } from '../types/parking';
import {
  Cpu,
  Code,
  Copy,
  Check,
  Send,
  Usb,
  Wifi,
  Radio,
  Cable,
  Terminal,
  Server,
} from 'lucide-react';

export const SystemView: React.FC = () => {
  const {
    systemStatus,
    rawPackets,
    ingestESP32Payload,
    setTransportMode,
    toggleDemoMode,
    connectWebSerial,
    disconnectWebSerial,
  } = useParking();

  const [sketchMode, setSketchMode] = useState<ESP32TransportMode>(systemStatus.transportMode);
  const [copiedCode, setCopiedCode] = useState(false);
  const [testPayloadSlot, setTestPayloadSlot] = useState('P01');
  const [testPayloadStatus, setTestPayloadStatus] = useState<'occupied' | 'available'>('occupied');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [pcLanIp, setPcLanIp] = useState('192.168.1.50');
  const [bayPins, setBayPins] = useState([
    { id: 'P01', trig: 5, echo: 18 },
    { id: 'P02', trig: 19, echo: 21 },
    { id: 'P03', trig: 22, echo: 23 },
    { id: 'P04', trig: 25, echo: 26 },
  ]);
  const [servoPin, setServoPin] = useState(13);

  const updateBayPin = (id: string, field: 'trig' | 'echo', value: number) => {
    const safePin = Math.max(0, Math.min(39, value));
    setBayPins((prev) => prev.map((b) => (b.id === id ? { ...b, [field]: safePin } : b)));
  };

  const bayArrayLiteral = bayPins
    .map((b) => `  {"${b.id}", ${b.trig}, ${b.echo}}`)
    .join(',\n');

  const threshold = systemStatus.distanceThresholdCm;

  const getFirmwareSketch = (mode: ESP32TransportMode) => {
    if (mode === 'serial') {
      return `/*
 * SMART PARK 360 — ESP32 USB Web Serial Firmware (No Wi-Fi Needed!)
 * Connect ESP32 via USB, then click "Connect USB" in Dashboard.
 * Baud Rate: 115200 | Library: ArduinoJson (v6/v7)
 */
#include <ArduinoJson.h>

struct BayPin { const char* id; int trig; int echo; };
BayPin bays[] = {
${bayArrayLiteral}
};
const int SERVO_PIN = ${servoPin};
const int BAY_COUNT = sizeof(bays) / sizeof(bays[0]);
const float OCCUPIED_CM = ${threshold}.0;

float readFilteredCm(int trig, int echo) {
  digitalWrite(trig, LOW); delayMicroseconds(2);
  digitalWrite(trig, HIGH); delayMicroseconds(10);
  digitalWrite(trig, LOW);
  long dur = pulseIn(echo, HIGH, 25000);
  if (dur == 0) return 200.0;
  return (dur * 0.0343f) / 2.0f;
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < BAY_COUNT; i++) {
    pinMode(bays[i].trig, OUTPUT);
    pinMode(bays[i].echo, INPUT);
  }
}

void loop() {
  JsonDocument doc;
  JsonArray arr = doc["slots"].to<JsonArray>();
  for (int i = 0; i < BAY_COUNT; i++) {
    float cm = readFilteredCm(bays[i].trig, bays[i].echo);
    JsonObject s = arr.add<JsonObject>();
    s["id"] = bays[i].id;
    s["distance"] = round(cm * 10) / 10.0;
    s["status"] = (cm > 1.0 && cm < OCCUPIED_CM) ? "occupied" : "available";
  }
  serializeJson(doc, Serial);
  Serial.println(); // Newline-delimited JSON for Web Serial
  delay(1000);
}`;
    }

    if (mode === 'http') {
      return `/*
 * SMART PARK 360 — ESP32 Local HTTP REST Server (With CORS!)
 * Dashboard polls: GET http://<ESP32_IP>/api/parking
 */
#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>

const char* ssid = "${systemStatus.wifiSsid}";
const char* password = "YOUR_WIFI_PASSWORD";
WebServer server(80);

struct BayPin { const char* id; int trig; int echo; };
BayPin bays[] = {
${bayArrayLiteral}
};
const int SERVO_PIN = ${servoPin};
const int BAY_COUNT = sizeof(bays) / sizeof(bays[0]);

float readCm(int trig, int echo) {
  digitalWrite(trig, LOW); delayMicroseconds(2);
  digitalWrite(trig, HIGH); delayMicroseconds(10);
  digitalWrite(trig, LOW);
  long dur = pulseIn(echo, HIGH, 25000);
  return dur == 0 ? 200.0 : (dur * 0.0343f) / 2.0f;
}

void handleParking() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  JsonDocument doc;
  doc["rssi"] = WiFi.RSSI();
  doc["ip"] = WiFi.localIP().toString();
  JsonArray arr = doc["slots"].to<JsonArray>();
  for (int i = 0; i < BAY_COUNT; i++) {
    float cm = readCm(bays[i].trig, bays[i].echo);
    JsonObject s = arr.add<JsonObject>();
    s["id"] = bays[i].id;
    s["distance"] = round(cm);
    s["status"] = (cm > 1 && cm < ${threshold}) ? "occupied" : "available";
  }
  String out; serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < BAY_COUNT; i++) { pinMode(bays[i].trig, OUTPUT); pinMode(bays[i].echo, INPUT); }
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  Serial.println(WiFi.localIP());
  server.on("/api/parking", HTTP_GET, handleParking);
  server.begin();
}

void loop() { server.handleClient(); }`;
    }

    if (mode === 'websocket') {
      return `/*
 * SMART PARK 360 — ESP32 WebSocket Live Stream
 * Library: Links2004/WebSockets + ArduinoJson
 * Dashboard connects to: ws://<ESP32_IP>:81
 */
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ArduinoJson.h>

const char* ssid = "${systemStatus.wifiSsid}";
const char* password = "YOUR_WIFI_PASSWORD";
WebSocketsServer webSocket(81);

void setup() {
  Serial.begin(115200);
  pinMode(${bayPins[0].trig}, OUTPUT); pinMode(${bayPins[0].echo}, INPUT);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(400);
  Serial.println(WiFi.localIP());
  webSocket.begin();
}

void loop() {
  webSocket.loop();
  static unsigned long lastSend = 0;
  if (millis() - lastSend > 800) {
    lastSend = millis();
    digitalWrite(${bayPins[0].trig}, LOW); delayMicroseconds(2);
    digitalWrite(${bayPins[0].trig}, HIGH); delayMicroseconds(10);
    digitalWrite(${bayPins[0].trig}, LOW);
    float cm = pulseIn(${bayPins[0].echo}, HIGH, 25000) * 0.0343f / 2.0f;
    if (cm == 0) cm = 195.0;

    JsonDocument doc;
    doc["id"] = "P01";
    doc["distance"] = round(cm);
    doc["status"] = (cm < ${threshold}) ? "occupied" : "available";
    doc["rssi"] = WiFi.RSSI();
    String json; serializeJson(doc, json);
    webSocket.broadcastTXT(json);
  }
}`;
    }

    // Default: Dashboard Bridge Push
    return `/*
 * SMART PARK 360 — ESP32 HTTP Push to Vite Dashboard Bridge (Recommended!)
 * Zero CORS issues. ESP32 pushes sensor array every 1.5s to your PC's LAN IP.
 * Make sure PC & ESP32 are on the same Wi-Fi network.
 */
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* ssid = "${systemStatus.wifiSsid}";
const char* password = "YOUR_WIFI_PASSWORD";
const char* bridgeUrl = "http://${pcLanIp}:5173/api/esp32/ingest";

struct BayPin { const char* id; int trig; int echo; };
BayPin bays[] = {
${bayArrayLiteral}
};
const int SERVO_PIN = ${servoPin};
const int BAY_COUNT = sizeof(bays) / sizeof(bays[0]);

float readDistanceCm(int trig, int echo) {
  digitalWrite(trig, LOW); delayMicroseconds(2);
  digitalWrite(trig, HIGH); delayMicroseconds(10);
  digitalWrite(trig, LOW);
  long dur = pulseIn(echo, HIGH, 25000);
  return dur == 0 ? 195.0 : (dur * 0.0343f) / 2.0f;
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < BAY_COUNT; i++) {
    pinMode(bays[i].trig, OUTPUT);
    pinMode(bays[i].echo, INPUT);
  }
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\\nConnected! IP: " + WiFi.localIP().toString());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(bridgeUrl);
    http.addHeader("Content-Type", "application/json");

    JsonDocument doc;
    doc["rssi"] = WiFi.RSSI();
    JsonArray arr = doc["slots"].to<JsonArray>();
    for (int i = 0; i < BAY_COUNT; i++) {
      float cm = readDistanceCm(bays[i].trig, bays[i].echo);
      JsonObject s = arr.add<JsonObject>();
      s["id"] = bays[i].id;
      s["distance"] = round(cm);
      s["status"] = (cm > 1.0 && cm < ${threshold}.0) ? "occupied" : "available";
    }

    String payload;
    serializeJson(doc, payload);
    int code = http.POST(payload);
    Serial.printf("Bridge POST -> HTTP %d\\n", code);
    http.end();
  }
  delay(1500);
}`;
  };

  const firmwareCode = getFirmwareSketch(sketchMode);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(firmwareCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSendTestPayload = async () => {
    const dist = testPayloadStatus === 'occupied' ? 12 : 185;
    const payload = JSON.stringify({
      slots: [{ id: testPayloadSlot, status: testPayloadStatus, distance: dist }],
    });

    // Also POST to local Vite Bridge if running so bridge pipeline can be tested end-to-end!
    try {
      await fetch('/api/esp32/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
    } catch {
      // Ignore if static build
    }

    ingestESP32Payload(payload, systemStatus.transportMode);
    setTestResult(`Injected ${testPayloadSlot} → ${testPayloadStatus.toUpperCase()} (${dist} cm)`);
    setTimeout(() => setTestResult(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <span>ESP32 Hardware Integration Studio</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real multi-transport hardware bridge (LAN HTTP Bridge, Direct Poll, WebSocket, and USB Web Serial) + C++ Firmware & Pinouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {systemStatus.serialSupported && (
            <button
              onClick={() => (systemStatus.serialConnected ? disconnectWebSerial() : connectWebSerial())}
              className={`px-3 py-1.5 rounded-xl font-semibold border flex items-center space-x-1.5 transition ${
                systemStatus.serialConnected
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-500/35 text-cyan-300'
              }`}
            >
              <Usb className="w-3.5 h-3.5" />
              <span>{systemStatus.serialConnected ? 'Disconnect USB ESP32' : 'Connect USB ESP32'}</span>
            </button>
          )}
          <button
            onClick={() => toggleDemoMode(!systemStatus.isDemoMode)}
            className={`px-3 py-1.5 rounded-xl font-bold uppercase tracking-wider border transition ${
              systemStatus.isDemoMode
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : systemStatus.isConnected
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            }`}
          >
            {systemStatus.isDemoMode
              ? 'Demo Active (Click for Hardware)'
              : systemStatus.isConnected
              ? `Hardware Online (${systemStatus.transportMode.toUpperCase()})`
              : `Listening (${systemStatus.transportMode.toUpperCase()})`}
          </button>
        </div>
      </div>

      {/* Transport Mode Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            id: 'bridge' as const,
            title: 'Vite LAN Bridge',
            icon: <Server className="w-4 h-4 text-emerald-400" />,
            desc: 'ESP32 POSTs to /api/esp32/ingest. Zero CORS issues.',
          },
          {
            id: 'http' as const,
            title: 'Direct ESP32 HTTP',
            icon: <Wifi className="w-4 h-4 text-cyan-400" />,
            desc: 'Dashboard polls http://<ESP32_IP>/api/parking.',
          },
          {
            id: 'websocket' as const,
            title: 'WebSocket Stream',
            icon: <Radio className="w-4 h-4 text-indigo-400" />,
            desc: 'Instant push frames over ws://<ESP32_IP>:81.',
          },
          {
            id: 'serial' as const,
            title: 'USB Web Serial',
            icon: <Usb className="w-4 h-4 text-amber-400" />,
            desc: 'Direct USB cable JSON stream (115200 baud).',
          },
        ].map((item) => {
          const active = systemStatus.transportMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setTransportMode(item.id);
                setSketchMode(item.id);
              }}
              className={`glass-card rounded-2xl p-4 text-left transition ${
                active ? 'border-cyan-400/60 ring-1 ring-cyan-400/30' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center space-x-2">
                  {item.icon}
                  <span>{item.title}</span>
                </span>
                {active && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/35">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">{item.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Payload Tester + Live Packet Console */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Interactive Payload Injector */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Send className="w-4 h-4 text-cyan-400" />
              <span>Bridge & Payload Simulator</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Fires a real HTTP POST to <code className="text-cyan-300">/api/esp32/ingest</code> & updates the live floorplan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Slot ID</label>
              <select
                value={testPayloadSlot}
                onChange={(e) => setTestPayloadSlot(e.target.value)}
                className="w-full px-3 py-2 inset-surface rounded-xl text-xs text-white focus:outline-none"
              >
                {['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', 'P09', 'P10', 'P11', 'P12'].map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Bay Status</label>
              <select
                value={testPayloadStatus}
                onChange={(e) => setTestPayloadStatus(e.target.value as 'occupied' | 'available')}
                className="w-full px-3 py-2 inset-surface rounded-xl text-xs text-white focus:outline-none"
              >
                <option value="occupied">Occupied (Car Parked)</option>
                <option value="available">Available (Empty)</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleSendTestPayload}
                className="w-full py-2 px-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center space-x-1.5 shadow-lg shadow-cyan-600/20"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send JSON</span>
              </button>
            </div>
          </div>

          {testResult && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-mono animate-fade-in">
              {testResult}
            </div>
          )}

          {/* Editable Pinout & Wiring Reference */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-white flex items-center space-x-1.5">
                <Cable className="w-3.5 h-3.5 text-amber-400" />
                <span>Editable ESP32 GPIO Pinout (Syncs to Sketch)</span>
              </h4>
              <span className="text-[10px] font-mono text-cyan-400">Live Config</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-left">
                <thead className="text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-1.5 pr-2">Bay / Module</th>
                    <th className="py-1.5 pr-2">Trig / PWM GPIO</th>
                    <th className="py-1.5 pr-2">Echo GPIO (3.3V)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono text-slate-300">
                  {bayPins.map((b) => (
                    <tr key={b.id}>
                      <td className="py-1.5 pr-2 font-sans text-slate-200">{b.id} (HC-SR04)</td>
                      <td className="py-1.5 pr-2">
                        <input
                          type="number"
                          min={0}
                          max={39}
                          value={b.trig}
                          onChange={(e) => updateBayPin(b.id, 'trig', Number(e.target.value))}
                          className="w-16 px-2 py-0.5 inset-surface rounded text-cyan-300 font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-cyan-400"
                        />
                      </td>
                      <td className="py-1.5 pr-2">
                        <input
                          type="number"
                          min={0}
                          max={39}
                          value={b.echo}
                          onChange={(e) => updateBayPin(b.id, 'echo', Number(e.target.value))}
                          className="w-16 px-2 py-0.5 inset-surface rounded text-amber-300 font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-1.5 pr-2 font-sans text-slate-200">Gate Servo (SG90)</td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        min={0}
                        max={39}
                        value={servoPin}
                        onChange={(e) => setServoPin(Math.max(0, Math.min(39, Number(e.target.value))))}
                        className="w-16 px-2 py-0.5 inset-surface rounded text-emerald-300 font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                      />
                    </td>
                    <td className="py-1.5 pr-2 text-slate-500">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-400">
              Hardware tip: HC-SR04 Echo outputs 5V. Use a 1kΩ + 2kΩ resistor divider down to 3.3V to protect ESP32 GPIOs (avoid input-only GPIOs 34-39 for Trig).
            </p>
          </div>
        </div>

        {/* Live Raw Telemetry Packet Inspector */}
        <div className="glass-card rounded-2xl p-5 flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Live JSON Packet Monitor</span>
              </h3>
              <p className="text-xs text-slate-400">Real-time incoming ESP32 / Bridge frames</p>
            </div>
            <span className="text-[11px] font-mono text-slate-400">{systemStatus.packetCount} packets</span>
          </div>

          <div className="flex-1 inset-surface rounded-2xl p-3 font-mono text-[11px] space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
            {rawPackets.length === 0 ? (
              <div className="text-slate-500 text-center py-12">
                Waiting for telemetry frames...
              </div>
            ) : (
              rawPackets.map((pkt) => (
                <div key={pkt.id} className="p-2 rounded-lg bg-black/35 border border-white/5 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-cyan-400 uppercase font-bold">[{pkt.source}]</span>
                    <span className="text-slate-500">{pkt.timestamp}</span>
                  </div>
                  <div className="text-emerald-300 break-all">{pkt.payload}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Firmware Code Generator */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Code className="w-4 h-4 text-cyan-400" />
              <span>Ready-to-Flash ESP32 Arduino C++ Sketch</span>
            </h3>
            <p className="text-xs text-slate-400">
              Select your transport mode and flash directly via Arduino IDE or PlatformIO.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sketchMode === 'bridge' && (
              <div className="flex items-center space-x-1.5 inset-surface rounded-xl px-2.5 py-1 text-xs">
                <span className="text-slate-400">PC LAN IP:</span>
                <input
                  type="text"
                  value={pcLanIp}
                  onChange={(e) => setPcLanIp(e.target.value)}
                  className="w-28 bg-transparent font-mono text-cyan-300 focus:outline-none"
                />
              </div>
            )}
            <div className="flex items-center space-x-1 inset-surface rounded-xl p-1 text-xs">
              {(['bridge', 'http', 'websocket', 'serial'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setSketchMode(m)}
                  className={`px-2.5 py-1 rounded-lg font-semibold uppercase transition ${
                    sketchMode === m ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              onClick={handleCopyCode}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs flex items-center space-x-1.5 transition"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copied!' : 'Copy Sketch'}</span>
            </button>
          </div>
        </div>

        <pre className="p-4 inset-surface rounded-2xl text-xs font-mono text-cyan-300 overflow-x-auto max-h-96 custom-scrollbar leading-relaxed">
          {firmwareCode}
        </pre>
      </div>
    </div>
  );
};
