// A link carries the craftcore line protocol: text lines in both directions, the same on Bluetooth LE, TCP (port 5025)
// and the demo device. Lines starting with "++" are the adapter's own commands; every other line belongs to the device.

export type LinkKind = 'ble' | 'tcp' | 'demo';

export interface Link {
  readonly kind: LinkKind;
  open(): Promise<void>;
  send(line: string): Promise<void>;
  onLine(cb: (line: string) => void): () => void;
  onClose(cb: (reason?: string) => void): () => void;
  close(): void;
}

// Splits a byte or text stream into lines; "\r\n" and "\n" both end a line, empty lines are dropped.
export class LineSplitter {
  private rest = '';
  private readonly out: (line: string) => void;
  constructor(out: (line: string) => void) { this.out = out; }
  push(text: string) {
    const parts = (this.rest + text).split(/\r?\n/);
    this.rest = parts.pop() ?? '';
    for (const p of parts) if (p.length) this.out(p);
  }
  reset() { this.rest = ''; }
}

// Small event helper shared by the links
export class Listeners<T> {
  private set = new Set<(v: T) => void>();
  add(cb: (v: T) => void) { this.set.add(cb); return () => { this.set.delete(cb); }; }
  emit(v: T) { for (const cb of [...this.set]) cb(v); }
}

// Sends a line and resolves with the lines that come back until the device has been quiet for `quietMs`
// (replies to "++" commands come at once; "++help" is two lines). Rejects if nothing comes within `timeoutMs`.
export function ask(link: Link, line: string, { timeoutMs = 3000, quietMs = 250 } = {}): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const got: string[] = [];
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const done = (err?: Error) => { off(); clearTimeout(limit); clearTimeout(quiet); err ? reject(err) : resolve(got); };
    const off = link.onLine((l) => { got.push(l); clearTimeout(quiet); quiet = setTimeout(() => done(), quietMs); });
    const limit = setTimeout(() => (got.length ? done() : done(new Error('no reply'))), timeoutMs);
    link.send(line).catch((e) => done(e));
  });
}
