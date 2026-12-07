export type SlotStatus = 'available' | 'occupied' | 'reserved' | 'offline';

export type VehicleType = 'car' | 'ev' | 'compact' | 'handicap' | 'suv' | 'scooter';

export type AppTheme = 'obsidian' | 'aurora' | 'carbon';

export type ESP32TransportMode = 'bridge' | 'http' | 'websocket' | 'serial';

export interface ParkingSlot {
  id: string; // e.g. "P01", "P02"
  slotNumber: string;
  status: SlotStatus;
  sensorDistanceCm: number; // ultrasonic reading in cm
  sensorStatus: 'online' | 'degraded' | 'offline';
  lastUpdated: string;
  floor: string; // e.g. "Level 1"
  zone: string; // e.g. "Zone A"
  reservedBy?: string;
  vehicleType?: VehicleType;
  vehicleColor?: string;
  parkedTimeSeconds?: number;
  voltage?: number;
  rssiOffset?: number;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  slotId: string;
  type: 'entry' | 'exit' | 'reserve' | 'sensor_status' | 'esp32_connect' | 'esp32_disconnect';
  description: string;
  severity: 'info' | 'warning' | 'success' | 'danger';
}

export interface GateLog {
  id: string;
  time: string;
  plate: string;
  direction: 'Entry' | 'Exit';
  slot: string;
  status: 'Approved' | 'Completed';
}

export interface RawTelemetryPacket {
  id: string;
  timestamp: string;
  source: ESP32TransportMode | 'simulator';
  payload: string;
}

export interface WeatherInfo {
  temperature: number; // Celsius
  feelsLike: number;
  condition: string;
  humidity: number;
  windSpeed: number; // km/h
  icon: string;
  locationName: string;
  lastUpdated: string;
  isCustomLocation?: boolean;
}

export interface ESP32SystemStatus {
  isConnected: boolean;
  isDemoMode: boolean;
  transportMode: ESP32TransportMode;
  wifiSsid: string;
  wifiSignalRssi: number; // e.g. -58 dBm
  ipAddress: string;
  sensorsOnline: number;
  totalSensors: number;
  lastPacketTime: string;
  uptimeSeconds: number;
  packetCount: number;
  errorRate: number; // percentage
  apiEndpoint: string;
  wsEndpoint: string;
  serialSupported: boolean;
  serialConnected: boolean;
  baudRate: number;
  distanceThresholdCm: number;
}

export interface AnalyticsSummary {
  hourlyOccupancy: { hour: string; occupancy: number; entries: number; exits: number }[];
  dailyTrends: { day: string; occupancyPct: number; totalVehicles: number }[];
  slotDistribution: { name: string; value: number; color: string }[];
  peakHour: string;
  averageParkDurationMinutes: number;
}
