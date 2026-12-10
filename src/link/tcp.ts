import TcpSocket from 'react-native-tcp-socket';
import { type Link, LineSplitter, Listeners } from './link';

// The adapter's TCP socket on the local network, port 5025 (the same line protocol). Wi-Fi settings cannot be changed
// over it: the adapter refuses "++wifi <network>" on the network link.
export const PORT = 5025;

export class TcpLink implements Link {
  readonly kind = 'tcp' as const;
  private socket: ReturnType<typeof TcpSocket.createConnection> | null = null;
  private lines = new Listeners<string>();
  private closed = new Listeners<string | undefined>();
  private splitter = new LineSplitter((l) => this.lines.emit(l));

  constructor(readonly host: string, readonly port = PORT) {}

  open() {
    return new Promise<void>((resolve, reject) => {
      let up = false;
      const s = TcpSocket.createConnection({ host: this.host, port: this.port, connectTimeout: 5000 } as any, () => { up = true; resolve(); });
      s.setEncoding('utf8');
      s.on('data', (d) => this.splitter.push(typeof d === 'string' ? d : d.toString('utf8')));
      s.on('error', (e) => { if (!up) reject(e); });
      s.on('close', () => { this.socket = null; this.splitter.reset(); if (up) this.closed.emit(undefined); });
      this.socket = s;
    });
  }

  async send(line: string) {
    if (!this.socket) throw new Error('not connected');
    this.socket.write(line.endsWith('\n') ? line : line + '\n');
  }

  onLine(cb: (line: string) => void) { return this.lines.add(cb); }
  onClose(cb: (reason?: string) => void) { return this.closed.add(cb); }
  close() { this.socket?.destroy(); this.socket = null; }
}
