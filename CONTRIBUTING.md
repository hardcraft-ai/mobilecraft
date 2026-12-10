# Contributing

Contributions are welcome: a view for an adapter, a translation, fixes, reports from phones and tablets the app was
tried on.

## Original work only

Everything in this repository must be original work, written by you or by your AI assistant, and released under the
Apache License 2.0. Nothing copyrighted by someone else is added, even in part: no copied code, artwork, icons or text.
Libraries come in as dependencies in `package.json`, never copied into the tree.

## No data leaves the phone

MobileCraft has no account, no analytics, no crash reporting and no advertising, and talks only to the adapters the
user connects to. A contribution that sends anything anywhere else will not be merged. This is also what the app's
privacy statement promises (`docs/privacy.md`).

## A new adapter

An adapter built on [craftcore](https://github.com/hardcraft-ai/craftcore) already works in the console. To give it
quick commands, add it to `src/devices.ts`; to give it a view of its own, add a screen and say in the pull request which
board it was tested on. Add a demo adapter for it in `src/link/demo.ts` so it can be tried without hardware.

## Before a pull request

```
npm run typecheck
npm test
```
