import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type {
  ParkingSlot,
  ActivityEvent,
  WeatherInfo,
  ESP32SystemStatus,
  SlotStatus,
  AppTheme,
  ESP32TransportMode,
  GateLog,
  RawTelemetryPacket,
  VehicleType,
} from '../types/parking';
import { fetchUserLocationWeather, fetchCityCoords, fetchWeatherForCoords } from '../services/weatherService';

interface SerialPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

interface NavigatorWithSerial extends Navigator {
  serial?: {
    requestPort: () => Promise<SerialPortLike>;
  };
}

const VEHICLE_PALETTE = [
  '#f43f5e', // Crimson Sport
  '#38bdf8', // Sky Electric
  '#fbbf24', // Racing Amber
  '#34d399', // Mint Eco
  '#a78bfa', // Violet Metallic
  '#fb7185', // Coral Coupe
  '#e2e8f0', // Pearl White
  '#f97316', // Sunset Orange
];

const pickVehicleColor = (seed: string) => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return VEHICLE_PALETTE[Math.abs(hash) % VEHICLE_PALETTE.length];
};

const generatePlate = () => {
  const prefixes = ['SP', 'EV', 'IO', 'CT', 'NX'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(1000 + Math.random() * 8999);
  const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26)) + String.fromCharCode(65 + Math.floor(Math.random() * 26));
  return `${prefix}-${num}-${suffix}`;
};

interface ParkingContextType {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  slots: ParkingSlot[];
  systemStatus: ESP32SystemStatus;
  activityFeed: ActivityEvent[];
  gateLogs: GateLog[];
  rawPackets: RawTelemetryPacket[];
  weather: WeatherInfo | null;
  currentTime: Date;
  entryCount: number;
  exitCount: number;
  selectedSlot: ParkingSlot | null;
  isLoadingWeather: boolean;

  // Actions
  toggleDemoMode: (enabled?: boolean) => void;
  setTransportMode: (mode: ESP32TransportMode) => void;
  updateSlotStatus: (slotId: string, status: SlotStatus, distanceCm?: number, vehicleType?: VehicleType) => void;
  ingestESP32Payload: (rawJson: string, source?: ESP32TransportMode | 'simulator') => boolean;
  reserveSlot: (slotId: string, reservedBy: string) => void;
  clearReservation: (slotId: string) => void;
  updateESP32Config: (config: {
    apiEndpoint: string;
    wsEndpoint: string;
    wifiSsid?: string;
    distanceThresholdCm?: number;
    transportMode?: ESP32TransportMode;
  }) => void;
  setSelectedSlot: (slot: ParkingSlot | null) => void;
  refreshWeather: () => void;
  setCustomLocation: (cityName: string) => Promise<boolean>;
  simulateVehicleEntry: () => void;
  simulateVehicleExit: () => void;
  sendGateCommand: (action: 'open' | 'close') => Promise<void>;
  connectWebSerial: () => Promise<boolean>;
  disconnectWebSerial: () => Promise<void>;
  clearActivityFeed: () => void;
  testESP32Connection: () => Promise<boolean>;
}

const initialSlots: ParkingSlot[] = [
  { id: 'P01', slotNumber: 'P01', status: 'available', sensorDistanceCm: 185, sensorStatus: 'online', lastUpdated: 'Just now', floor: 'Level 1', zone: 'Zone A', vehicleType: 'car', vehicleColor: '#38bdf8', voltage: 3.31, rssiOffset: 1 },
  { id: 'P02', slotNumber: 'P02', status: 'occupied', sensorDistanceCm: 14, sensorStatus: 'online', lastUpdated: '1 min ago', floor: 'Level 1', zone: 'Zone A', vehicleType: 'car', vehicleColor: '#f43f5e', parkedTimeSeconds: 1240, voltage: 3.29, rssiOffset: -1 },
  { id: 'P03', slotNumber: 'P03', status: 'available', sensorDistanceCm: 190, sensorStatus: 'online', lastUpdated: 'Just now', floor: 'Level 1', zone: 'Zone A', vehicleType: 'ev', vehicleColor: '#34d399', voltage: 3.32, rssiOffset: 2 },
  { id: 'P04', slotNumber: 'P04', status: 'occupied', sensorDistanceCm: 16, sensorStatus: 'online', lastUpdated: '4 mins ago', floor: 'Level 1', zone: 'Zone A', vehicleType: 'suv', vehicleColor: '#fbbf24', parkedTimeSeconds: 820, voltage: 3.28, rssiOffset: 0 },
  { id: 'P05', slotNumber: 'P05', status: 'occupied', sensorDistanceCm: 11, sensorStatus: 'online', lastUpdated: '3 mins ago', floor: 'Level 1', zone: 'Zone B', vehicleType: 'car', vehicleColor: '#a78bfa', parkedTimeSeconds: 3420, voltage: 3.30, rssiOffset: -2 },
  { id: 'P06', slotNumber: 'P06', status: 'reserved', sensorDistanceCm: 180, sensorStatus: 'online', lastUpdated: '10 mins ago', floor: 'Level 1', zone: 'Zone B', reservedBy: 'VIP #1042', vehicleType: 'car', vehicleColor: '#f97316', voltage: 3.31, rssiOffset: 1 },
  { id: 'P07', slotNumber: 'P07', status: 'available', sensorDistanceCm: 192, sensorStatus: 'online', lastUpdated: 'Just now', floor: 'Level 2', zone: 'Zone C', vehicleType: 'compact', vehicleColor: '#fb7185', voltage: 3.33, rssiOffset: 0 },
  { id: 'P08', slotNumber: 'P08', status: 'occupied', sensorDistanceCm: 15, sensorStatus: 'online', lastUpdated: '12 mins ago', floor: 'Level 2', zone: 'Zone C', vehicleType: 'ev', vehicleColor: '#22d3ee', parkedTimeSeconds: 4100, voltage: 3.27, rssiOffset: -1 },
  { id: 'P09', slotNumber: 'P09', status: 'available', sensorDistanceCm: 182, sensorStatus: 'online', lastUpdated: 'Just now', floor: 'Level 2', zone: 'Zone D', vehicleType: 'handicap', vehicleColor: '#38bdf8', voltage: 3.31, rssiOffset: 2 },
  { id: 'P10', slotNumber: 'P10', status: 'occupied', sensorDistanceCm: 13, sensorStatus: 'online', lastUpdated: '6 mins ago', floor: 'Level 2', zone: 'Zone D', vehicleType: 'scooter', vehicleColor: '#f97316', parkedTimeSeconds: 1560, voltage: 3.30, rssiOffset: 1 },
  { id: 'P11', slotNumber: 'P11', status: 'occupied', sensorDistanceCm: 12, sensorStatus: 'online', lastUpdated: '8 mins ago', floor: 'Level 2', zone: 'Zone D', vehicleType: 'car', vehicleColor: '#e2e8f0', parkedTimeSeconds: 2100, voltage: 3.29, rssiOffset: -2 },
  { id: 'P12', slotNumber: 'P12', status: 'reserved', sensorDistanceCm: 175, sensorStatus: 'online', lastUpdated: '15 mins ago', floor: 'Level 2', zone: 'Zone D', reservedBy: 'Staff #0089', vehicleType: 'ev', vehicleColor: '#34d399', voltage: 3.32, rssiOffset: 0 },
];

const getDefaultBridgeEndpoint = () => {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/api/esp32/state`;
  }
  return 'http://localhost:5173/api/esp32/state';
};

const navWithSerial = (typeof navigator !== 'undefined' ? navigator : undefined) as NavigatorWithSerial | undefined;

const initialSystemStatus: ESP32SystemStatus = {
  isConnected: false,
  isDemoMode: true,
  transportMode: 'bridge',
  wifiSsid: 'SmartCity_IoT_5G',
  wifiSignalRssi: -58,
  ipAddress: '192.168.1.120',
  sensorsOnline: 12,
  totalSensors: 12,
  lastPacketTime: new Date().toLocaleTimeString(),
  uptimeSeconds: 14820,
  packetCount: 3840,
  errorRate: 0.2,
  apiEndpoint: getDefaultBridgeEndpoint(),
  wsEndpoint: 'ws://192.168.1.120:81',
  serialSupported: Boolean(navWithSerial?.serial),
  serialConnected: false,
  baudRate: 115200,
  distanceThresholdCm: 35,
};

const ParkingContext = createContext<ParkingContextType | undefined>(undefined);

export const ParkingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('smpk_theme') as AppTheme | null;
      if (saved === 'obsidian' || saved === 'aurora' || saved === 'carbon') return saved;
    }
    return 'obsidian';
  });

  const [slots, setSlots] = useState<ParkingSlot[]>(initialSlots);
  const [systemStatus, setSystemStatus] = useState<ESP32SystemStatus>(initialSystemStatus);
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>([
    {
      id: 'evt-1',
      timestamp: new Date(Date.now() - 60000).toLocaleTimeString(),
      slotId: 'P02',
      type: 'entry',
      description: 'Vehicle parked → P02 occupied (14 cm)',
      severity: 'danger',
    },
    {
      id: 'evt-2',
      timestamp: new Date(Date.now() - 180000).toLocaleTimeString(),
      slotId: 'P05',
      type: 'entry',
      description: 'Vehicle parked → P05 occupied (11 cm)',
      severity: 'danger',
    },
    {
      id: 'evt-3',
      timestamp: new Date(Date.now() - 300000).toLocaleTimeString(),
      slotId: 'P01',
      type: 'exit',
      description: 'Vehicle departed → P01 available (185 cm)',
      severity: 'success',
    },
    {
      id: 'evt-4',
      timestamp: new Date(Date.now() - 450000).toLocaleTimeString(),
      slotId: 'SYSTEM',
      type: 'esp32_connect',
      description: 'ESP32 telemetry engine initialized (v4.0)',
      severity: 'info',
    },
  ]);

  const [gateLogs, setGateLogs] = useState<GateLog[]>([
    { id: 'gl-1', time: '10:43:12 AM', plate: 'EV-8921-CA', direction: 'Entry', slot: 'P02', status: 'Approved' },
    { id: 'gl-2', time: '10:41:05 AM', plate: 'SP-3049-NY', direction: 'Exit', slot: 'P01', status: 'Completed' },
    { id: 'gl-3', time: '10:37:40 AM', plate: 'CT-5510-TX', direction: 'Entry', slot: 'P05', status: 'Approved' },
    { id: 'gl-4', time: '10:32:18 AM', plate: 'NX-9021-FL', direction: 'Exit', slot: 'P07', status: 'Completed' },
  ]);

  const [rawPackets, setRawPackets] = useState<RawTelemetryPacket[]>([]);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [entryCount, setEntryCount] = useState<number>(34);
  const [exitCount, setExitCount] = useState<number>(26);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const serialPortRef = useRef<SerialPortLike | null>(null);
  const serialReaderActiveRef = useRef<boolean>(false);

  // Sync theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('smpk_theme', theme);
  }, [theme]);

  const setTheme = (nextTheme: AppTheme) => {
    setThemeState(nextTheme);
  };

  // Derive selectedSlot live so modals stay synchronized with real-time sensor telemetry
  const selectedSlot = selectedSlotId ? slots.find((s) => s.id === selectedSlotId) ?? null : null;
  const setSelectedSlot = useCallback((slot: ParkingSlot | null) => {
    setSelectedSlotId(slot ? slot.id : null);
  }, []);

  // 1. Live Clock & Occupied Dwell Timer (1s tick)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      setSystemStatus((prev) => ({
        ...prev,
        uptimeSeconds: prev.uptimeSeconds + 1,
      }));
      setSlots((prev) =>
        prev.map((slot) =>
          slot.status === 'occupied'
            ? { ...slot, parkedTimeSeconds: (slot.parkedTimeSeconds ?? 0) + 1 }
            : slot
        )
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 2. Weather & Location Initialization
  const refreshWeather = useCallback(async () => {
    setIsLoadingWeather(true);
    const data = await fetchUserLocationWeather('San Francisco, CA');
    setWeather(data);
    setIsLoadingWeather(false);
  }, []);

  useEffect(() => {
    refreshWeather();
  }, [refreshWeather]);

  const setCustomLocation = async (cityName: string): Promise<boolean> => {
    setIsLoadingWeather(true);
    const coords = await fetchCityCoords(cityName);
    if (coords) {
      const data = await fetchWeatherForCoords(coords.lat, coords.lon, coords.name);
      setWeather({ ...data, isCustomLocation: true });
      setIsLoadingWeather(false);
      return true;
    }
    setIsLoadingWeather(false);
    return false;
  };

  // Helper to add activity feed event
  const addActivity = useCallback((
    slotId: string,
    type: ActivityEvent['type'],
    description: string,
    severity: ActivityEvent['severity']
  ) => {
    const newEvent: ActivityEvent = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      slotId,
      type,
      description,
      severity,
    };
    setActivityFeed((prev) => [newEvent, ...prev.slice(0, 49)]);
  }, []);

  const recordRawPacket = useCallback((payload: string, source: RawTelemetryPacket['source']) => {
    const packet: RawTelemetryPacket = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      source,
      payload,
    };
    setRawPackets((prev) => [packet, ...prev.slice(0, 29)]);
  }, []);

  // 3. Update Slot Status
  const updateSlotStatus = useCallback(
    (slotId: string, status: SlotStatus, distanceCm?: number, vehicleType?: VehicleType) => {
      const timeFormatted = new Date().toLocaleTimeString();
      const normalizedId = slotId.toUpperCase();

      setSlots((prev) =>
        prev.map((slot) => {
          if (slot.id === normalizedId) {
            const oldStatus = slot.status;
            const newDistance = distanceCm ?? (status === 'occupied' ? 12 : 185);
            const nextVehicleColor =
              oldStatus !== 'occupied' && status === 'occupied'
                ? pickVehicleColor(`${normalizedId}-${Date.now()}`)
                : slot.vehicleColor;

            if (oldStatus !== status) {
              if (status === 'occupied') {
                setEntryCount((c) => c + 1);
                addActivity(normalizedId, 'entry', `Vehicle parked → ${normalizedId} occupied (${newDistance} cm)`, 'danger');
                setGateLogs((logs) => [
                  {
                    id: Math.random().toString(36).substring(2, 9),
                    time: timeFormatted,
                    plate: generatePlate(),
                    direction: 'Entry',
                    slot: normalizedId,
                    status: 'Approved',
                  },
                  ...logs.slice(0, 14),
                ]);
              } else if (status === 'available' && oldStatus === 'occupied') {
                setExitCount((c) => c + 1);
                addActivity(normalizedId, 'exit', `Vehicle departed → ${normalizedId} available (${newDistance} cm)`, 'success');
                setGateLogs((logs) => [
                  {
                    id: Math.random().toString(36).substring(2, 9),
                    time: timeFormatted,
                    plate: generatePlate(),
                    direction: 'Exit',
                    slot: normalizedId,
                    status: 'Completed',
                  },
                  ...logs.slice(0, 14),
                ]);
              }
            }

            return {
              ...slot,
              status,
              sensorStatus: status === 'offline' ? 'offline' : 'online',
              sensorDistanceCm: newDistance,
              lastUpdated: timeFormatted,
              vehicleType: vehicleType ?? slot.vehicleType,
              vehicleColor: nextVehicleColor,
              parkedTimeSeconds:
                status === 'occupied'
                  ? oldStatus === 'occupied'
                    ? slot.parkedTimeSeconds ?? 0
                    : 0
                  : undefined,
            };
          }
          return slot;
        })
      );

      setSystemStatus((prev) => ({
        ...prev,
        lastPacketTime: timeFormatted,
        packetCount: prev.packetCount + 1,
      }));
    },
    [addActivity]
  );

  // Universal ESP32 JSON payload parser (works for Bridge, HTTP, WebSocket, USB Serial, and Manual Tester)
  const ingestESP32Payload = useCallback(
    (rawJson: string, source: RawTelemetryPacket['source'] = 'bridge'): boolean => {
      try {
        const data = JSON.parse(rawJson);
        recordRawPacket(rawJson, source);

        const threshold = systemStatus.distanceThresholdCm || 35;

        const applySlotItem = (item: {
          id?: string;
          slot_id?: string;
          status?: SlotStatus;
          distance?: number;
          distance_cm?: number;
          vehicleType?: VehicleType;
        }) => {
          const id = (item.id || item.slot_id || '').toUpperCase();
          if (!id) return;
          const dist =
            typeof item.distance === 'number'
              ? item.distance
              : typeof item.distance_cm === 'number'
              ? item.distance_cm
              : undefined;
          const status: SlotStatus =
            item.status ||
            (typeof dist === 'number' && dist > 0 && dist < threshold ? 'occupied' : 'available');
          updateSlotStatus(id, status, dist, item.vehicleType);
        };

        if (Array.isArray(data.slots)) {
          data.slots.forEach(applySlotItem);
        } else if (data.id || data.slot_id) {
          applySlotItem(data);
        }

        if (typeof data.rssi === 'number' || typeof data.ip === 'string' || typeof data.ssid === 'string') {
          setSystemStatus((prev) => ({
            ...prev,
            wifiSignalRssi: typeof data.rssi === 'number' ? data.rssi : prev.wifiSignalRssi,
            ipAddress: typeof data.ip === 'string' ? data.ip : prev.ipAddress,
            wifiSsid: typeof data.ssid === 'string' ? data.ssid : prev.wifiSsid,
          }));
        }

        return true;
      } catch {
        return false;
      }
    },
    [recordRawPacket, systemStatus.distanceThresholdCm, updateSlotStatus]
  );

  // 4. Reserve Slot & Clear Reservation
  const reserveSlot = (slotId: string, reservedBy: string) => {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          addActivity(slotId, 'reserve', `Slot ${slotId} reserved for ${reservedBy}`, 'warning');
          return {
            ...slot,
            status: 'reserved',
            reservedBy,
            lastUpdated: new Date().toLocaleTimeString(),
          };
        }
        return slot;
      })
    );
  };

  const clearReservation = (slotId: string) => {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.id === slotId) {
          addActivity(slotId, 'reserve', `Reservation cleared for Slot ${slotId}`, 'info');
          return {
            ...slot,
            status: 'available',
            reservedBy: undefined,
            lastUpdated: new Date().toLocaleTimeString(),
          };
        }
        return slot;
      })
    );
  };

  // 5. Toggle Demo Mode & Transport Mode
  const toggleDemoMode = (enabled?: boolean) => {
    setSystemStatus((prev) => {
      const nextMode = enabled !== undefined ? enabled : !prev.isDemoMode;
      if (nextMode) {
        addActivity('SYSTEM', 'esp32_connect', 'Demo simulation mode enabled', 'warning');
        setSlots(initialSlots);
      } else {
        addActivity(
          'SYSTEM',
          'esp32_disconnect',
          `Hardware Mode active (${prev.transportMode.toUpperCase()}). Listening for ESP32 packets...`,
          'info'
        );
      }
      return {
        ...prev,
        isDemoMode: nextMode,
      };
    });
  };

  const setTransportMode = (mode: ESP32TransportMode) => {
    setSystemStatus((prev) => {
      const nextApi =
        mode === 'bridge'
          ? getDefaultBridgeEndpoint()
          : prev.apiEndpoint.includes('/api/esp32/state')
          ? `http://${prev.ipAddress}/api/parking`
          : prev.apiEndpoint;

      return {
        ...prev,
        transportMode: mode,
        apiEndpoint: nextApi,
        isConnected: mode === 'serial' ? prev.serialConnected : false,
      };
    });
    addActivity('SYSTEM', 'esp32_connect', `Switched ESP32 transport to ${mode.toUpperCase()}`, 'info');
  };

  // 6. Manual Vehicle Simulations
  const simulateVehicleEntry = () => {
    const availableSlots = slots.filter((s) => s.status === 'available');
    if (availableSlots.length > 0) {
      const target = availableSlots[Math.floor(Math.random() * availableSlots.length)];
      const dist = Math.floor(Math.random() * 10) + 8;
      updateSlotStatus(target.id, 'occupied', dist);
      recordRawPacket(JSON.stringify({ slot_id: target.id, status: 'occupied', distance_cm: dist }), 'simulator');
    }
  };

  const simulateVehicleExit = () => {
    const occupiedSlots = slots.filter((s) => s.status === 'occupied');
    if (occupiedSlots.length > 0) {
      const target = occupiedSlots[Math.floor(Math.random() * occupiedSlots.length)];
      const dist = Math.floor(Math.random() * 20) + 175;
      updateSlotStatus(target.id, 'available', dist);
      recordRawPacket(JSON.stringify({ slot_id: target.id, status: 'available', distance_cm: dist }), 'simulator');
    }
  };

  // 7. Demo Mode Simulation Loop
  useEffect(() => {
    if (!systemStatus.isDemoMode) return;

    const interval = setInterval(() => {
      if (Math.random() < 0.35) {
        const randIndex = Math.floor(Math.random() * slots.length);
        const slot = slots[randIndex];
        if (slot.status === 'available') {
          const dist = Math.floor(Math.random() * 8) + 8;
          updateSlotStatus(slot.id, 'occupied', dist);
          recordRawPacket(JSON.stringify({ slot_id: slot.id, status: 'occupied', distance_cm: dist }), 'simulator');
        } else if (slot.status === 'occupied') {
          const dist = Math.floor(Math.random() * 25) + 175;
          updateSlotStatus(slot.id, 'available', dist);
          recordRawPacket(JSON.stringify({ slot_id: slot.id, status: 'available', distance_cm: dist }), 'simulator');
        }
      }
    }, 4500);

    return () => clearInterval(interval);
  }, [systemStatus.isDemoMode, slots, updateSlotStatus, recordRawPacket]);

  // 8A. Real ESP32 Polling Logic (Bridge or Direct HTTP Mode when Demo Mode is OFF)
  useEffect(() => {
    if (systemStatus.isDemoMode) return;
    if (systemStatus.transportMode !== 'bridge' && systemStatus.transportMode !== 'http') return;

    const endpoint =
      systemStatus.transportMode === 'bridge' ? getDefaultBridgeEndpoint() : systemStatus.apiEndpoint;

    const pollESP32 = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2800);

        const res = await fetch(endpoint, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = await res.json();
        const hasDeviceHeartbeat =
          systemStatus.transportMode === 'http' || Boolean(data.isConnected);

        if (hasDeviceHeartbeat) {
          setSystemStatus((prev) => ({
            ...prev,
            isConnected: true,
            ipAddress: data.lastDeviceIp ? String(data.lastDeviceIp).replace('::ffff:', '') : prev.ipAddress,
            sensorsOnline: Array.isArray(data.slots) && data.slots.length > 0 ? data.slots.length : prev.totalSensors,
            lastPacketTime: new Date().toLocaleTimeString(),
          }));
        } else {
          setSystemStatus((prev) => ({
            ...prev,
            isConnected: false,
          }));
        }

        if (Array.isArray(data.slots) && data.slots.length > 0) {
          ingestESP32Payload(JSON.stringify({ slots: data.slots }), systemStatus.transportMode);
        }
      } catch {
        setSystemStatus((prev) => ({
          ...prev,
          isConnected: false,
          sensorsOnline: 0,
        }));
      }
    };

    pollESP32();
    const interval = setInterval(pollESP32, 2000);
    return () => clearInterval(interval);
  }, [systemStatus.isDemoMode, systemStatus.transportMode, systemStatus.apiEndpoint, ingestESP32Payload]);

  // 8B. Real ESP32 WebSocket Client (Active when Demo Mode is OFF & transport === 'websocket')
  useEffect(() => {
    if (systemStatus.isDemoMode || systemStatus.transportMode !== 'websocket') return;

    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let isCancelled = false;

    const connectWs = () => {
      if (isCancelled) return;
      try {
        ws = new WebSocket(systemStatus.wsEndpoint);
        ws.onopen = () => {
          setSystemStatus((prev) => ({
            ...prev,
            isConnected: true,
            sensorsOnline: prev.totalSensors,
            lastPacketTime: new Date().toLocaleTimeString(),
          }));
          addActivity('SYSTEM', 'esp32_connect', `WebSocket connected: ${systemStatus.wsEndpoint}`, 'success');
        };
        ws.onmessage = (event) => {
          if (typeof event.data === 'string') {
            ingestESP32Payload(event.data, 'websocket');
          }
        };
        ws.onerror = () => {
          setSystemStatus((prev) => ({ ...prev, isConnected: false }));
        };
        ws.onclose = () => {
          setSystemStatus((prev) => ({ ...prev, isConnected: false }));
          if (!isCancelled) {
            reconnectTimer = setTimeout(connectWs, 3500);
          }
        };
      } catch {
        setSystemStatus((prev) => ({ ...prev, isConnected: false }));
      }
    };

    connectWs();

    return () => {
      isCancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [systemStatus.isDemoMode, systemStatus.transportMode, systemStatus.wsEndpoint, addActivity, ingestESP32Payload]);

  // 8C. Real USB Web Serial API Connection (Chrome / Edge)
  const connectWebSerial = async (): Promise<boolean> => {
    const serial = (navigator as NavigatorWithSerial).serial;
    if (!serial) {
      addActivity('SYSTEM', 'esp32_disconnect', 'Web Serial API requires Chrome or Edge browser.', 'warning');
      return false;
    }

    try {
      const port = await serial.requestPort();
      await port.open({ baudRate: systemStatus.baudRate });
      serialPortRef.current = port;
      serialReaderActiveRef.current = true;

      setSystemStatus((prev) => ({
        ...prev,
        isDemoMode: false,
        transportMode: 'serial',
        serialConnected: true,
        isConnected: true,
        sensorsOnline: prev.totalSensors,
        lastPacketTime: new Date().toLocaleTimeString(),
      }));

      addActivity('SYSTEM', 'esp32_connect', 'ESP32 connected over USB Web Serial (115200 baud)', 'success');

      // Background read loop for newline-delimited JSON from ESP32 Serial.println(...)
      const readLoop = async () => {
        if (!port.readable) return;
        const decoder = new TextDecoder();
        const reader = port.readable.getReader();
        let buffer = '';
        try {
          while (serialReaderActiveRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split(/\r?\n/);
              buffer = lines.pop() ?? '';
              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('{')) {
                  ingestESP32Payload(trimmed, 'serial');
                }
              }
            }
          }
        } catch {
          // Stream closed or unplugged
        } finally {
          reader.releaseLock();
        }
      };

      void readLoop();
      return true;
    } catch {
      return false;
    }
  };

  const disconnectWebSerial = async () => {
    serialReaderActiveRef.current = false;
    if (serialPortRef.current) {
      try {
        await serialPortRef.current.close();
      } catch {
        // Ignore close errors
      }
      serialPortRef.current = null;
    }
    setSystemStatus((prev) => ({
      ...prev,
      serialConnected: false,
      isConnected: false,
    }));
    addActivity('SYSTEM', 'esp32_disconnect', 'ESP32 USB Serial disconnected', 'info');
  };

  // Send Barrier Gate Command to Vite Bridge or direct ESP32
  const sendGateCommand = async (action: 'open' | 'close') => {
    try {
      await fetch('/api/esp32/gate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
    } catch {
      // Safe fallback in standalone static mode
    }
  };

  const updateESP32Config = (config: {
    apiEndpoint: string;
    wsEndpoint: string;
    wifiSsid?: string;
    distanceThresholdCm?: number;
    transportMode?: ESP32TransportMode;
  }) => {
    setSystemStatus((prev) => ({
      ...prev,
      apiEndpoint: config.apiEndpoint,
      wsEndpoint: config.wsEndpoint,
      wifiSsid: config.wifiSsid ?? prev.wifiSsid,
      distanceThresholdCm: config.distanceThresholdCm ?? prev.distanceThresholdCm,
      transportMode: config.transportMode ?? prev.transportMode,
    }));
    addActivity('SYSTEM', 'esp32_connect', `Updated ESP32 endpoint configuration`, 'info');
  };

  const testESP32Connection = async (): Promise<boolean> => {
    const endpoint =
      systemStatus.transportMode === 'bridge' ? getDefaultBridgeEndpoint() : systemStatus.apiEndpoint;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(endpoint, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        const active = systemStatus.transportMode === 'http' || Boolean(data.isConnected);
        setSystemStatus((prev) => ({
          ...prev,
          isConnected: active,
          lastPacketTime: new Date().toLocaleTimeString(),
        }));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const clearActivityFeed = () => {
    setActivityFeed([]);
  };

  return (
    <ParkingContext.Provider
      value={{
        theme,
        setTheme,
        slots,
        systemStatus,
        activityFeed,
        gateLogs,
        rawPackets,
        weather,
        currentTime,
        entryCount,
        exitCount,
        selectedSlot,
        isLoadingWeather,
        toggleDemoMode,
        setTransportMode,
        updateSlotStatus,
        ingestESP32Payload,
        reserveSlot,
        clearReservation,
        updateESP32Config,
        setSelectedSlot,
        refreshWeather,
        setCustomLocation,
        simulateVehicleEntry,
        simulateVehicleExit,
        sendGateCommand,
        connectWebSerial,
        disconnectWebSerial,
        clearActivityFeed,
        testESP32Connection,
      }}
    >
      {children}
    </ParkingContext.Provider>
  );
};

export const useParking = () => {
  const context = useContext(ParkingContext);
  if (!context) {
    throw new Error('useParking must be used within a ParkingProvider');
  }
  return context;
};
