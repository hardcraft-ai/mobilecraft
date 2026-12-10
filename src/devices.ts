// What the app knows about each kind of adapter. The kind comes from the name ("buscraft-xxxxxx") until craftcore
// has a command that says it (++info). A new adapter = a new entry here, and a view in screens/views if it has one.

export interface Kind {
  id: string;
  title: string;
  what: string;
  quick: { label: string; line: string }[];   // one-tap commands in the console
}

export const KINDS: Kind[] = [
  { id: 'buscraft', title: 'BusCraft', what: 'Wireless GPIB adapter',
    quick: [{ label: 'Identify', line: '*IDN?' }, { label: 'Read', line: '++read' }, { label: 'Bus lines', line: '++lines' }] },
  { id: 'obdcraft', title: 'ObdCraft', what: 'Car diagnostics reader (read only)',
    quick: [{ label: 'CAN', line: '++can' }, { label: 'Engine rpm', line: '++obd 01 0C' }, { label: 'Coolant', line: '++obd 01 05' }] },
  { id: 'iotcraft', title: 'IoTCraft', what: 'Home sensor network node', quick: [] },
];

const GENERIC: Kind = { id: 'craft', title: 'Hardcraft adapter', what: 'craftcore device', quick: [] };

export function kindOf(name: string): Kind {
  const prefix = name.toLowerCase().split('-')[0];
  return KINDS.find((k) => k.id === prefix) ?? GENERIC;
}

export const CORE_QUICK = [
  { label: 'Help', line: '++help' },
  { label: 'Version', line: '++ver' },
  { label: 'Wi-Fi', line: '++wifi' },
  { label: 'Firmware', line: '++fw' },
];
