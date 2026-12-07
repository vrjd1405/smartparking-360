import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';

interface BridgedSlot {
  id: string;
  status: 'available' | 'occupied' | 'reserved' | 'offline';
  distance?: number;
  vehicleType?: 'car' | 'ev' | 'compact' | 'handicap';
  updatedAt: string;
}

/**
 * Lightweight in-memory ESP32 HTTP Bridge for local development & preview.
 * Lets a real ESP32 POST JSON directly to `http://<PC_LAN_IP>:5173/api/esp32/ingest`
 * with zero CORS friction, while the browser dashboard reads `/api/esp32/state`.
 */
function esp32BridgePlugin(): Plugin {
  const slotStore = new Map<string, BridgedSlot>();
  let lastIngestAt: string | null = null;
  let totalPackets = 0;
  let lastDeviceIp: string | null = null;
  let gateCommand: { action: 'open' | 'close' | 'idle'; issuedAt: string } = {
    action: 'idle',
    issuedAt: new Date().toISOString(),
  };

  const handleRequest = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url?.split('?')[0];
    if (!url || !url.startsWith('/api/esp32')) {
      return next();
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (url === '/api/esp32/ingest' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 64 * 1024) {
          req.destroy();
        }
      });
      req.on('end', () => {
        try {
          const payload = JSON.parse(body || '{}');
          const now = new Date().toISOString();
          lastIngestAt = now;
          totalPackets += 1;
          lastDeviceIp = req.socket.remoteAddress || null;

          const items: Array<{
            id?: string;
            slot_id?: string;
            status?: BridgedSlot['status'];
            distance?: number;
            distance_cm?: number;
            vehicleType?: BridgedSlot['vehicleType'];
          }> = Array.isArray(payload.slots) ? payload.slots : [payload];

          for (const item of items) {
            const slotId = (item.id || item.slot_id || '').toUpperCase();
            if (!slotId) continue;
            const distance = typeof item.distance === 'number'
              ? item.distance
              : typeof item.distance_cm === 'number'
              ? item.distance_cm
              : undefined;
            const derivedStatus: BridgedSlot['status'] =
              item.status ||
              (typeof distance === 'number' && distance > 0 && distance < 35 ? 'occupied' : 'available');

            slotStore.set(slotId, {
              id: slotId,
              status: derivedStatus,
              distance,
              vehicleType: item.vehicleType,
              updatedAt: now,
            });
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: true,
              received: items.length,
              gateCommand,
              serverTime: now,
            })
          );
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }));
        }
      });
      return;
    }

    if (url === '/api/esp32/state' && req.method === 'GET') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          isConnected: lastIngestAt !== null && Date.now() - Date.parse(lastIngestAt) < 15000,
          lastIngestAt,
          totalPackets,
          lastDeviceIp,
          gateCommand,
          slots: Array.from(slotStore.values()),
        })
      );
      return;
    }

    if (url === '/api/esp32/gate' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        try {
          const payload = JSON.parse(body || '{}');
          if (payload.action === 'open' || payload.action === 'close' || payload.action === 'idle') {
            gateCommand = { action: payload.action, issuedAt: new Date().toISOString() };
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, gateCommand }));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false }));
        }
      });
      return;
    }

    next();
  };

  return {
    name: 'esp32-bridge-middleware',
    configureServer(server) {
      server.middlewares.use(handleRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleRequest);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), esp32BridgePlugin()],
  server: {
    host: true, // Bind 0.0.0.0 so physical ESP32 devices on LAN can reach the dev server!
  },
});
