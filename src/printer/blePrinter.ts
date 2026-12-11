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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class BleThermalPrinterManager {
  private device: BluetoothDevice | null = null;
  private writeCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private state: PrinterConnectionState = 'disconnected';
  private listeners = new Set<StatusListener>();
  private reconnectAttempted = false;

  constructor() {
    if (!this.isBluetoothSupported()) {
      this.state = 'unsupported';
    }
  }

  isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  getSnapshot(): PrinterStatusSnapshot {
    return {
      state: this.state,
      deviceId: this.device?.id ?? null,
      deviceName: this.device?.name ?? null,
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

  private handleDisconnected = () => {
    this.writeCharacteristic = null;
    this.setState(this.isBluetoothSupported() ? 'disconnected' : 'unsupported');
  };

  private async connectToDevice(device: BluetoothDevice): Promise<{ id: string; name: string }> {
    device.removeEventListener('gattserverdisconnected', this.handleDisconnected);
    device.addEventListener('gattserverdisconnected', this.handleDisconnected);

    if (!device.gatt) {
      throw new PrinterError('CONNECTION_FAILED', 'Device does not expose GATT server');
    }

    const server = await device.gatt.connect();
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
    this.writeCharacteristic = foundChar;
    this.setState('connected');

    return {
      id: device.id,
      name: device.name || 'เครื่องพิมพ์บลูทูธ',
    };
  }

  /**
   * Open Web Bluetooth chooser and connect to a thermal printer.
   */
  async connect(): Promise<{ id: string; name: string }> {
    if (!this.isBluetoothSupported() || !navigator.bluetooth) {
      this.setState('unsupported');
      throw new PrinterError('UNSUPPORTED', 'Web Bluetooth API is not supported');
    }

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
   * Attempt silent auto-reconnect to the last known printer using getDevices() if supported.
   */
  async tryAutoReconnect(lastDeviceId: string | null): Promise<{ id: string; name: string } | null> {
    if (this.reconnectAttempted || !lastDeviceId || !this.isBluetoothSupported()) {
      return null;
    }
    this.reconnectAttempted = true;

    const bt = navigator.bluetooth as Bluetooth & {
      getDevices?: () => Promise<BluetoothDevice[]>;
    };
    if (typeof bt.getDevices !== 'function') {
      return null;
    }

    try {
      const devices = await bt.getDevices();
      const target = devices.find((d) => d.id === lastDeviceId);
      if (!target) return null;

      this.setState('reconnecting');
      const result = await Promise.race([
        this.connectToDevice(target),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
      ]);

      if (!result) {
        this.setState('disconnected');
        return null;
      }
      return result;
    } catch {
      this.setState('disconnected');
      return null;
    }
  }

  disconnect(): void {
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
