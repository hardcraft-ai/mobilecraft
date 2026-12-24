# MobileCraft

One phone and tablet app for every [Hardcraft](https://hardcraft.ai) adapter: find them over Bluetooth and on the local
network, put them on Wi-Fi, and talk to them. iPhone, iPad and Android, built with Expo (React Native).

> **Status:** just started (December 2026). The table below says exactly what exists.

## What it does

- **Finds adapters** in one list: Bluetooth LE advertisements of the craftcore service, DNS-SD on the local network
  (`_hardcraft._tcp`, and `_scpi-raw._tcp` that BusCraft announces), or an address you type.
- **Puts an adapter on Wi-Fi** over Bluetooth: network name and password go to the adapter only. Adapters accept Wi-Fi
  settings over Bluetooth or USB, never over the network.
- **Console** for any adapter built on [craftcore](https://github.com/hardcraft-ai/craftcore): the same line protocol on
  every link, `++` lines are the adapter's own commands. Quick commands for each kind of adapter.
- **Demo adapters** inside the app (Settings), to try everything without hardware.

| Part | State |
|---|---|
| Bluetooth LE and TCP links, line protocol | Written; tested against the demo adapters, not yet on a phone with a real adapter |
| Discovery: Bluetooth, DNS-SD, typed address | Written |
| Wi-Fi setup over Bluetooth | Written |
| Console with quick commands | Written |
| Demo BusCraft and ObdCraft | Written, unit tests |
| Views of their own for BusCraft (reading, series) and ObdCraft | Not yet |
| Firmware update (`++fw`) | Not yet |
| App Store and Google Play | Not yet |

## Adapters

| Adapter | Kind | |
|---|---|---|
| [BusCraft](https://github.com/hardcraft-ai/buscraft) | Wireless GPIB adapter | console, quick commands |
| [ObdCraft](https://github.com/hardcraft-ai/obdcraft) | Car diagnostics reader, read only | console, quick commands |
| Any craftcore device | | console |

## Build

```
npm install
npm run typecheck
npm test                       # line protocol and demo adapters, in Node
npx expo run:ios               # or run:android, on a device: Bluetooth does not work in simulators
```

Release builds are made with EAS Build (`eas.json`).

## Privacy

MobileCraft collects no data: no account, no analytics, no third-party services. It talks only to the adapters you
connect to. Privacy statement and support: [hardcraft.ai/app](https://hardcraft.ai/app/) (also [docs/privacy.md](docs/privacy.md)).

## Licence

Apache License 2.0, [LICENSE](LICENSE). [MobileCraft](https://hardcraft.ai/mobilecraft/) is part of [Hardcraft](https://hardcraft.ai).
