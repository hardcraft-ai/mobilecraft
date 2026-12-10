import { type Link, Listeners } from './link';

// Demo devices: simulated adapters inside the app, for trying MobileCraft without hardware, for screenshots and for
// app review. They answer the craftcore commands and a small part of their own command set with made-up values.

export interface DemoSpec { name: string; title: string; what: string; serial: string; help: string; device: (line: string, s: DemoState) => string[] | null }
export interface DemoState { addr: number; pending: string | null; wifi: { ssid: string } | null; led: boolean; can: string }

const CORE_HELP = '++id (name on the network, serial number)  ++ver  ++fw (firmware update state)  ++wifi [ssid password | off]  ++led [0|1]  ++rst  ++help';
const VERSION = '0.3.0';

const busDevice = (line: string, s: DemoState): string[] | null => {
  const [cmd, arg] = line.split(/\s+/, 2);
  if (cmd === '++addr') { if (arg != null) { s.addr = Number(arg) | 0; return []; } return [String(s.addr)]; }
  if (cmd === '++read') {
    const q = s.pending; s.pending = null;
    if (s.addr !== 22) return ['error: no reply from address ' + s.addr];
    if (q === '*IDN?') return ['DEMO INSTRUMENTS,DMM 1,0,1.0'];
    return [(1.00021 + (Math.random() - 0.5) * 0.00008).toExponential(5).replace('e+', 'E+').replace(/^/, '+')];
  }
  if (cmd === '++lines') return ['ren ifc ndac nrfd dav eoi atn srq (all released)'];
  if (cmd.startsWith('++')) return null;
  s.pending = line.trim();
  return [];
};

const obdDevice = (line: string, s: DemoState): string[] | null => {
  const p = line.trim().split(/\s+/);
  if (p[0] === '++can') { if (p.length > 1) s.can = p.slice(1).join(' '); return ['can ' + s.can]; }
  if (p[0] === '++obd') {
    const pid = (p[2] ?? '').toUpperCase();
    if (p[1] === '01' && pid === '0C') { const rpm = Math.round(780 + Math.random() * 40) * 4; return [`7E8 41 0C ${(rpm >> 8).toString(16).padStart(2, '0').toUpperCase()} ${(rpm & 255).toString(16).padStart(2, '0').toUpperCase()}, ok 1`]; }
    if (p[1] === '01' && pid === '05') return [`7E8 41 05 ${(40 + 48).toString(16).toUpperCase()}, ok 1`];
    return ['7E8 7F 01 12, ok 1'];
  }
  return null;
};

export const DEMOS: DemoSpec[] = [
  { name: 'buscraft-d3m0a1', title: 'BusCraft', what: 'BusCraft GPIB adapter', serial: 'E6614103D3M0A1', device: busDevice,
    help: '++addr [0-30]  ++read [eoi|n]  ++lines  (demo: an instrument answers at address 22)' },
  { name: 'obdcraft-d3m0b2', title: 'ObdCraft', what: 'ObdCraft car diagnostics reader', serial: 'E6614103D3M0B2', device: obdDevice,
    help: '++can [bitrate] [listen|normal|selftest]  ++obd [@id] byte ... (hex, reading services only)' },
];

export class DemoLink implements Link {
  readonly kind = 'demo' as const;
  private lines = new Listeners<string>();
  private closed = new Listeners<string | undefined>();
  private state: DemoState = { addr: 1, pending: null, wifi: null, led: false, can: '500000 listen' };
  private open_ = false;

  readonly spec: DemoSpec;
  constructor(spec: DemoSpec) { this.spec = spec; }

  async open() { await delay(300); this.open_ = true; }

  async send(line: string) {
    if (!this.open_) throw new Error('not connected');
    const out = this.answer(line.trim());
    for (const l of out) { await delay(40); this.lines.emit(l); }
  }

  private answer(line: string): string[] {
    const s = this.state, d = this.spec;
    const own = d.device(line, s);
    if (own) return own;
    const [cmd, ...rest] = line.split(' ');
    const arg = rest.join(' ').trim();
    switch (cmd) {
      case '++id': return [`${d.name}, serial ${d.serial}, fw-pico ${VERSION}`];
      case '++ver': return [`${d.what}, fw-pico ${VERSION}`];
      case '++help': return [CORE_HELP, d.help];
      case '++fw': return [`fw: running ${VERSION}, confirmed`];
      case '++led': if (arg) { s.led = arg !== '0'; return []; } return [s.led ? '1' : '0'];
      case '++rst': return [];
      case '++wifi':
        if (arg === 'off') s.wifi = null;
        else if (arg) s.wifi = { ssid: arg.startsWith('"') ? arg.slice(1, arg.indexOf('"', 1)) : arg.split(' ')[0] };
        return [s.wifi ? `wifi ${s.wifi.ssid}: up, 192.168.1.57 port 5025 (${d.name}.local)` : 'wifi off'];
      default: return cmd.startsWith('++') ? ['error: unknown command, ++help lists them'] : [];
    }
  }

  onLine(cb: (line: string) => void) { return this.lines.add(cb); }
  onClose(cb: (reason?: string) => void) { return this.closed.add(cb); }
  close() { this.open_ = false; }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
