import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Zeroconf from 'react-native-zeroconf';
import { State } from 'react-native-ble-plx';
import { ble, blePermission, SERVICE } from './link/ble';
import { PORT } from './link/tcp';
import { DEMOS, DemoSpec } from './link/demo';

// One list of adapters from every way of finding them: Bluetooth LE advertisements (the craftcore service), DNS-SD on
// the local network (_hardcraft._tcp, and _scpi-raw._tcp that BusCraft announces), demo adapters and addresses typed by hand.
// The same adapter found several ways is one entry: the key is its name in lower case ("buscraft-1a2b3c").

export interface Entry {
  key: string;
  name: string;
  ble?: { id: string; rssi: number | null };
  net?: { host: string; port: number };
  demo?: DemoSpec;
  seen: number;
}

export type BleProblem = null | 'off' | 'denied' | 'unsupported';

const NET_TYPES = ['hardcraft', 'scpi-raw'];

export function useDiscovery(demo: boolean, manual: { host: string; port: number }[]) {
  const [found, setFound] = useState<Record<string, Entry>>({});
  const [bleProblem, setBleProblem] = useState<BleProblem>(null);
  const merge = (key: string, part: Partial<Entry> & { name: string }) =>
    setFound((f) => ({ ...f, [key]: { ...(f[key] ?? { key, seen: 0 }), ...part, seen: Date.now() } as Entry }));

  // Bluetooth LE: scan only for the craftcore service
  useEffect(() => {
    let stop = false;
    let sub: { remove(): void } | null = null;
    (async () => {
      if (!(await blePermission())) { setBleProblem('denied'); return; }
      sub = ble().onStateChange((s) => {
        if (stop) return;
        if (s === State.PoweredOn) {
          setBleProblem(null);
          ble().startDeviceScan([SERVICE], { allowDuplicates: true }, (err, d) => {
            if (err || !d) return;
            const name = d.name ?? d.localName;
            if (!name) return;
            merge(name.toLowerCase(), { name, ble: { id: d.id, rssi: d.rssi } });
          });
        } else if (s === State.PoweredOff) setBleProblem('off');
        else if (s === State.Unauthorized) setBleProblem('denied');
        else if (s === State.Unsupported) setBleProblem('unsupported');
      }, true);
    })();
    return () => { stop = true; sub?.remove(); ble().stopDeviceScan().catch(() => {}); };
  }, []);

  // Local network: DNS-SD (Bonjour on iOS, NSD on Android)
  useEffect(() => {
    const zs = NET_TYPES.map((type) => {
      const z = new Zeroconf();
      z.on('resolved', (s: any) => {
        const host = (s.addresses ?? []).find((a: string) => /^\d+\.\d+\.\d+\.\d+$/.test(a)) ?? s.host;
        if (host && s.name) merge(String(s.name).toLowerCase(), { name: s.name, net: { host, port: s.port ?? PORT } });
      });
      z.on('error', () => {});
      try { z.scan(type, 'tcp', 'local.'); } catch {}
      return z;
    });
    return () => { for (const z of zs) { try { z.stop(); z.removeDeviceListeners(); } catch {} } };
  }, []);

  const list: Entry[] = [
    ...Object.values(found),
    ...manual.map((m) => ({ key: `${m.host}:${m.port}`, name: m.host, net: m, seen: Date.now() })),
    ...(demo ? DEMOS.map((d) => ({ key: d.name, name: d.name, demo: d, seen: Date.now() })) : []),
  ].sort((a, b) => a.name.localeCompare(b.name));

  return { list, bleProblem };
}

export const isIos = Platform.OS === 'ios';
