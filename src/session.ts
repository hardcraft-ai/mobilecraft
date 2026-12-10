import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from './link/link';
import { BleLink } from './link/ble';
import { TcpLink } from './link/tcp';
import { DemoLink } from './link/demo';
import { Entry } from './discovery';

// A connection to one adapter: picks the link (the network when the adapter is on it, else Bluetooth, else demo),
// keeps the console log and sends lines.

export interface LogLine { id: number; dir: 'in' | 'out' | 'note'; text: string }
export type SessionState = 'connecting' | 'open' | 'closed';

let nextId = 1;
const MAX_LOG = 500;

export function pickLink(e: Entry, prefer?: 'ble' | 'tcp'): Link {
  if (e.demo) return new DemoLink(e.demo);
  if (prefer === 'ble' && e.ble) return new BleLink(e.ble.id);
  if (e.net) return new TcpLink(e.net.host, e.net.port);
  if (e.ble) return new BleLink(e.ble.id);
  throw new Error('no way to reach ' + e.name);
}

export function useSession(entry: Entry, prefer?: 'ble' | 'tcp') {
  const [state, setState] = useState<SessionState>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<LogLine[]>([]);
  const [attempt, setAttempt] = useState(0);
  const link = useRef<Link | null>(null);

  const add = (dir: LogLine['dir'], text: string) =>
    setLog((l) => [...l.slice(-(MAX_LOG - 1)), { id: nextId++, dir, text }]);

  useEffect(() => {
    let l: Link;
    try { l = pickLink(entry, prefer); } catch (e: any) { setError(e.message); setState('closed'); return; }
    link.current = l;
    setState('connecting'); setError(null);
    const offLine = l.onLine((t) => add('in', t));
    const offClose = l.onClose((why) => { setState('closed'); if (why) setError(why); });
    l.open()
      .then(() => { setState('open'); add('out', '++id'); return l.send('++id'); })
      .catch((e) => { setState('closed'); setError(e?.message ?? String(e)); });
    return () => { offLine(); offClose(); l.close(); link.current = null; };
  }, [entry.key, prefer, attempt]);

  const send = useCallback(async (line: string) => {
    if (!link.current || !line.trim()) return;
    add('out', line);
    try { await link.current.send(line); } catch (e: any) { add('note', e?.message ?? String(e)); }
  }, []);

  return { state, error, log, send, link, kind: link.current?.kind, retry: () => setAttempt((a) => a + 1), clear: () => setLog([]) };
}
