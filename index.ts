// Hermes has no Node Buffer; the BLE link uses it for base64 and UTF-8
import { Buffer } from 'buffer';
const g = globalThis as any;
if (!g.Buffer) g.Buffer = Buffer;

import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
