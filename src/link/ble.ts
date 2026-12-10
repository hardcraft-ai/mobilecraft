import { BleManager, Device, Subscription, State } from 'react-native-ble-plx';
import { Platform, PermissionsAndroid } from 'react-native';
import { Buffer } from 'buffer';
import { type Link, LineSplitter, Listeners } from './link';

// craftcore GATT service (craftcore fw-pico/src/craft_gatt.gatt): write lines to Command, they come back as notifications
// on Response; Status reads as one text line (the Wi-Fi state). Writes need an encrypted link: the phone pairs on the
// first write (Just Works, no code to type).
export const SERVICE = 'b72b0001-ce61-48a9-8a39-81a476335192';
const COMMAND = 'b72b0002-ce61-48a9-8a39-81a476335192';
const RESPONSE = 'b72b0003-ce61-48a9-8a39-81a476335192';
const STATUS = 'b72b0005-ce61-48a9-8a39-81a476335192';

let manager: BleManager | null = null;
export function ble(): BleManager {
  if (!manager) manager = new BleManager();
  return manager;
}

// Android 12+ asks for "nearby devices" at run time; iOS asks by itself on first use
export async function blePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Platform.Version >= 31) {
    const r = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ]);
    return Object.values(r).every((v) => v === PermissionsAndroid.RESULTS.GRANTED);
  }
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return r === PermissionsAndroid.RESULTS.GRANTED;
}

export async function bleReady(): Promise<State> {
  return ble().state();
}

export class BleLink implements Link {
  readonly kind = 'ble' as const;
  private device: Device | null = null;
  private subs: Subscription[] = [];
  private lines = new Listeners<string>();
  private closed = new Listeners<string | undefined>();
  private splitter = new LineSplitter((l) => this.lines.emit(l));
  private chunk = 20;

  constructor(readonly id: string) {}

  async open() {
    const d = await ble().connectToDevice(this.id, { requestMTU: 247, timeout: 10000 });
    await d.discoverAllServicesAndCharacteristics();
    this.device = d;
    this.chunk = Math.max(20, (d.mtu ?? 23) - 3);
    this.subs.push(d.monitorCharacteristicForService(SERVICE, RESPONSE, (err, c) => {
      if (err || !c?.value) return;
      this.splitter.push(Buffer.from(c.value, 'base64').toString('utf8'));
    }));
    this.subs.push(d.onDisconnected((err) => { this.cleanup(); this.closed.emit(err?.message); }));
  }

  async send(line: string) {
    if (!this.device) throw new Error('not connected');
    const bytes = Buffer.from(line.endsWith('\n') ? line : line + '\n', 'utf8');
    for (let i = 0; i < bytes.length; i += this.chunk) {
      const part = Buffer.from(bytes.subarray(i, i + this.chunk)).toString('base64');
      await this.device.writeCharacteristicWithResponseForService(SERVICE, COMMAND, part);
    }
  }

  async status(): Promise<string | null> {
    if (!this.device) return null;
    const c = await this.device.readCharacteristicForService(SERVICE, STATUS);
    return c.value ? Buffer.from(c.value, 'base64').toString('utf8').trim() : null;
  }

  onLine(cb: (line: string) => void) { return this.lines.add(cb); }
  onClose(cb: (reason?: string) => void) { return this.closed.add(cb); }

  close() {
    const d = this.device;
    this.cleanup();
    d?.cancelConnection().catch(() => {});
  }

  private cleanup() {
    for (const s of this.subs) s.remove();
    this.subs = [];
    this.device = null;
    this.splitter.reset();
  }
}
