import type { PrinterConnectionState } from '../types';

export const THERMAL_PRINTER_OPTIONAL_SERVICES = [
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000fee7-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
];

export type PrinterErrorCode =
  | 'UNSUPPORTED'
  | 'NOT_CONNECTED'
  | 'CANCELLED'
  | 'NO_CHARACTERISTIC'
  | 'CONNECTION_FAILED'
  | 'WRITE_FAILED';

export class PrinterError extends Error {
  code: PrinterErrorCode;

  constructor(code: PrinterErrorCode, message: string) {
    super(message);
    this.name = 'PrinterError';
    this.code = code;
  }
}

export interface PrinterStatusSnapshot {
  state: PrinterConnectionState;
  deviceId: string | null;
  deviceName: string | null;
}

type StatusListener = (snapshot: PrinterStatusSnapshot) => void;

const CHUNK_SIZE = 128;
const CHUNK_DELAY_MS = 18;
const RECONNECT_BACKOFF_MS = [800, 1800, 3500, 6000, 10000];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class BleThermalPrinterManager {
  private device: BluetoothDevice | null = null;
  private writeCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private state: PrinterConnectionState = 'disconnected';
  private listeners = new Set<StatusListener>();
  private lastKnownDeviceId: string | null = null;
  private lastKnownDeviceName: string | null = null;
  private manualDisconnect = false;
  private reconnectingPromise: Promise<{ id: string; name: string } | null> | null = null;
  private reconnectTimer: number | null = null;
  private keepAliveTimer: number | null = null;
  private reconnectAttempts = 0;
  private watchedDevices = new WeakSet<BluetoothDevice>();

  constructor() {
    if (!this.isBluetoothSupported()) {
      this.state = 'unsupported';
    }
  }

  isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  setRememberedDevice(deviceId: string | null, deviceName?: string | null): void {
    if (deviceId) this.lastKnownDeviceId = deviceId;
    if (deviceName) this.lastKnownDeviceName = deviceName;
  }

  getSnapshot(): PrinterStatusSnapshot {
    return {
      state: this.state,
      deviceId: this.device?.id ?? this.lastKnownDeviceId,
      deviceName: this.device?.name ?? this.lastKnownDeviceName,
    };
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  private setState(next: PrinterConnectionState) {
    this.state = next;
    this.emit();
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private clearKeepAliveWatchdog() {
    if (this.keepAliveTimer !== null) {
      window.clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  private startKeepAliveWatchdog() {
    if (typeof window === 'undefined' || this.keepAliveTimer !== null) return;

    // Lightweight watchdog: detect silent GATT drops and reconnect automatically.
    this.keepAliveTimer = window.setInterval(() => {
      if (this.manualDisconnect || !this.isBluetoothSupported()) return;
      if (this.state === 'printing' || this.state === 'connecting') return;

      if (!this.isConnected()) {
        void this.tryAutoReconnect(this.lastKnownDeviceId, {
          deviceName: this.lastKnownDeviceName,
        });
      }
    }, 8000);
  }

  private scheduleAutoReconnect(delayMs?: number) {
    if (
      typeof window === 'undefined' ||
      this.manualDisconnect ||
      this.isConnected() ||
      !this.isBluetoothSupported()
    ) {
      return;
    }

    this.clearReconnectTimer();
    const waitMs =
      delayMs ??
      RECONNECT_BACKOFF_MS[Math.min(this.reconnectAttempts, RECONNECT_BACKOFF_MS.length - 1)];

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manualDisconnect && !this.isConnected()) {
        void this.tryAutoReconnect(this.lastKnownDeviceId, {
          deviceName: this.lastKnownDeviceName,
        });
      }
    }, waitMs);
  }

  private armAdvertisementWatcher(device: BluetoothDevice) {
    if (
      typeof device.watchAdvertisements !== 'function' ||
      this.watchedDevices.has(device)
    ) {
      return;
    }

    this.watchedDevices.add(device);
    device.addEventListener('advertisementreceived', () => {
      if (!this.manualDisconnect && !this.isConnected()) {
        void this.tryAutoReconnect(device.id, {
          force: true,
          deviceName: device.name ?? this.lastKnownDeviceName,
        });
      }
    });

    if (!device.watchingAdvertisements) {
      device.watchAdvertisements().catch(() => {
        // Ignore if browser does not permit background advertisement watching
      });
    }
  }

  private handleDisconnected = () => {
    this.writeCharacteristic = null;
    this.setState(this.isBluetoothSupported() ? 'disconnected' : 'unsupported');

    if (!this.manualDisconnect) {
      if (this.device) {
        this.armAdvertisementWatcher(this.device);
      }
      this.reconnectAttempts = 0;
      this.scheduleAutoReconnect(600);
    }
  };

  private async connectToDevice(device: BluetoothDevice): Promise<{ id: string; name: string }> {
    device.removeEventListener('gattserverdisconnected', this.handleDisconnected);
    device.addEventListener('gattserverdisconnected', this.handleDisconnected);

    if (!device.gatt) {
      throw new PrinterError('CONNECTION_FAILED', 'Device does not expose GATT server');
    }

    const server = device.gatt.connected ? device.gatt : await device.gatt.connect();
    const services = await server.getPrimaryServices();

    let foundChar: BluetoothRemoteGATTCharacteristic | null = null;

    // Prefer writeWithoutResponse for fast thermal throughput, fallback to write
    for (const service of services) {
      const chars = await service.getCharacteristics();
      for (const ch of chars) {
        if (ch.properties.writeWithoutResponse) {
          foundChar = ch;
          break;
        }
        if (ch.properties.write && !foundChar) {
          foundChar = ch;
        }
      }
      if (foundChar && foundChar.properties.writeWithoutResponse) {
        break;
      }
    }

    if (!foundChar) {
      server.disconnect();
      throw new PrinterError('NO_CHARACTERISTIC', 'No writable BLE characteristic found');
    }

    this.device = device;
    this.lastKnownDeviceId = device.id;
    if (device.name) {
      this.lastKnownDeviceName = device.name;
    }
    this.manualDisconnect = false;
    this.reconnectAttempts = 0;
    this.clearReconnectTimer();
    this.armAdvertisementWatcher(device);
    this.startKeepAliveWatchdog();
    this.writeCharacteristic = foundChar;
    this.setState('connected');

    return {
      id: device.id,
      name: device.name || 'เครื่องพิมพ์บลูทูธ',
    };
  }

  private async connectWithTimeout(
    device: BluetoothDevice,
    timeoutMs: number
  ): Promise<{ id: string; name: string } | null> {
    this.armAdvertisementWatcher(device);
    try {
      const res = await Promise.race([
        this.connectToDevice(device),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ]);
      return res;
    } catch {
      return null;
    }
  }

  /**
   * Open Web Bluetooth chooser and connect to a thermal printer.
   */
  async connect(): Promise<{ id: string; name: string }> {
    if (!this.isBluetoothSupported() || !navigator.bluetooth) {
      this.setState('unsupported');
      throw new PrinterError('UNSUPPORTED', 'Web Bluetooth API is not supported');
    }

    this.manualDisconnect = false;
    this.clearReconnectTimer();
    this.setState('connecting');
    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: THERMAL_PRINTER_OPTIONAL_SERVICES,
      });

      return await this.connectToDevice(device);
    } catch (err) {
      this.setState('disconnected');
      if (err instanceof PrinterError) {
        throw err;
      }
      const domErr = err as { name?: string; message?: string };
      if (domErr?.name === 'NotFoundError' || domErr?.name === 'AbortError') {
        throw new PrinterError('CANCELLED', 'User cancelled printer selection');
      }
      throw new PrinterError('CONNECTION_FAILED', domErr?.message || 'Failed to connect');
    }
  }

  /**
   * Attempt silent auto-reconnect immediately on app open, tab focus, or after GATT drop.
   * Matches by remembered device ID, remembered device name, or any permitted printer handle.
   */
  async tryAutoReconnect(
    lastDeviceId?: string | null,
    options: { force?: boolean; deviceName?: string | null } = {}
  ): Promise<{ id: string; name: string } | null> {
    if (lastDeviceId) {
      this.lastKnownDeviceId = lastDeviceId;
    }
    if (options.deviceName) {
      this.lastKnownDeviceName = options.deviceName;
    }

    if (this.isConnected() && this.device) {
      return {
        id: this.device.id,
        name: this.device.name || 'เครื่องพิมพ์บลูทูธ',
      };
    }

    if (!this.isBluetoothSupported() || !navigator.bluetooth) {
      return null;
    }

    if (this.manualDisconnect && !options.force) {
      return null;
    }

    if (this.reconnectingPromise) {
      return this.reconnectingPromise;
    }

    this.reconnectingPromise = (async () => {
      try {
        // 1. Try in-memory cached BluetoothDevice instance first
        if (this.device) {
          this.setState('reconnecting');
          const direct = await this.connectWithTimeout(this.device, 7000);
          if (direct) return direct;
        }

        // 2. Look up all previously permitted devices via navigator.bluetooth.getDevices()
        const bt = navigator.bluetooth as Bluetooth & {
          getDevices?: () => Promise<BluetoothDevice[]>;
        };
        if (typeof bt.getDevices !== 'function') {
          this.setState('disconnected');
          return null;
        }

        const devices = await bt.getDevices();
        if (devices.length === 0) {
          this.setState('disconnected');
          return null;
        }

        const targetId = this.lastKnownDeviceId || lastDeviceId || this.device?.id || null;
        const targetName = (this.lastKnownDeviceName || options.deviceName || '').trim().toLowerCase();

        // Build ordered unique candidate list: exact ID -> exact name -> other permitted devices
        const candidates: BluetoothDevice[] = [];
        const addCandidate = (d?: BluetoothDevice) => {
          if (d && !candidates.includes(d)) {
            candidates.push(d);
          }
        };

        if (targetId) {
          addCandidate(devices.find((d) => d.id === targetId));
        }
        if (targetName) {
          addCandidate(devices.find((d) => (d.name ?? '').trim().toLowerCase() === targetName));
        }
        for (const d of [...devices].reverse()) {
          addCandidate(d);
        }

        // Arm advertisement watchers on all known devices immediately so Chrome wakes BLE scan cache
        for (const candidate of candidates) {
          this.armAdvertisementWatcher(candidate);
        }

        this.setState('reconnecting');
        for (const candidate of candidates) {
          const result = await this.connectWithTimeout(candidate, 7000);
          if (result) {
            return result;
          }
        }

        this.setState('disconnected');
        this.reconnectAttempts += 1;
        if (!this.manualDisconnect) {
          this.scheduleAutoReconnect();
        }
        return null;
      } catch {
        this.setState('disconnected');
        this.reconnectAttempts += 1;
        if (!this.manualDisconnect) {
          this.scheduleAutoReconnect();
        }
        return null;
      } finally {
        this.reconnectingPromise = null;
      }
    })();

    return this.reconnectingPromise;
  }

  /**
   * Called when user switches back to the app: reset backoff and reconnect immediately if dropped.
   */
  onAppForegrounded(lastDeviceId?: string | null, lastDeviceName?: string | null): void {
    if (lastDeviceId) this.lastKnownDeviceId = lastDeviceId;
    if (lastDeviceName) this.lastKnownDeviceName = lastDeviceName;
    if (this.manualDisconnect || this.isConnected()) return;
    this.reconnectAttempts = 0;
    this.clearReconnectTimer();
    void this.tryAutoReconnect(this.lastKnownDeviceId, {
      deviceName: this.lastKnownDeviceName,
    });
  }

  /**
   * Ensure connection right before printing (retries silently in foreground if Android paused GATT).
   */
  async ensureConnected(
    lastDeviceId?: string | null,
    lastDeviceName?: string | null
  ): Promise<boolean> {
    if (this.isConnected()) return true;
    this.reconnectAttempts = 0;
    let res = await this.tryAutoReconnect(lastDeviceId, {
      force: true,
      deviceName: lastDeviceName,
    });
    if (!res || !this.isConnected()) {
      await sleep(300);
      res = await this.tryAutoReconnect(lastDeviceId, {
        force: true,
        deviceName: lastDeviceName,
      });
    }
    return Boolean(res && this.isConnected());
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.clearReconnectTimer();
    this.clearKeepAliveWatchdog();
    try {
      if (this.device?.gatt?.connected) {
        this.device.gatt.disconnect();
      }
    } catch {
      // ignore disconnect errors
    }
    this.writeCharacteristic = null;
    this.setState(this.isBluetoothSupported() ? 'disconnected' : 'unsupported');
  }

  /**
   * Release active BLE connection only when the app is actually being closed.
   */
  closeConnectionOnExit(): void {
    this.clearReconnectTimer();
    this.clearKeepAliveWatchdog();
    try {
      if (this.device?.gatt?.connected) {
        this.device.gatt.disconnect();
      }
    } catch {
      // ignore disconnect errors on page unload
    }
    this.writeCharacteristic = null;
  }

  isConnected(): boolean {
    return Boolean(this.device?.gatt?.connected && this.writeCharacteristic);
  }

  /**
   * Send ESC/POS payload in small BLE chunks with delay between writes to prevent GATT overflow.
   */
  async sendBytes(payload: Uint8Array): Promise<void> {
    if (!this.isBluetoothSupported()) {
      throw new PrinterError('UNSUPPORTED', 'Web Bluetooth not supported');
    }
    if (!this.device?.gatt?.connected || !this.writeCharacteristic) {
      this.setState('disconnected');
      throw new PrinterError('NOT_CONNECTED', 'Printer is not connected');
    }

    const ch = this.writeCharacteristic;
    this.setState('printing');

    try {
      for (let offset = 0; offset < payload.length; offset += CHUNK_SIZE) {
        const chunk = payload.slice(offset, Math.min(offset + CHUNK_SIZE, payload.length));
        if (ch.properties.writeWithoutResponse && typeof ch.writeValueWithoutResponse === 'function') {
          await ch.writeValueWithoutResponse(chunk);
        } else if (typeof ch.writeValueWithResponse === 'function') {
          await ch.writeValueWithResponse(chunk);
        } else {
          await ch.writeValue(chunk);
        }
        await sleep(CHUNK_DELAY_MS);
      }
      this.setState('connected');
    } catch (err) {
      const stillConnected = Boolean(this.device?.gatt?.connected);
      this.setState(stillConnected ? 'connected' : 'disconnected');
      const message = err instanceof Error ? err.message : 'BLE write failed';
      throw new PrinterError('WRITE_FAILED', message);
    }
  }
}

export const blePrinter = new BleThermalPrinterManager();
