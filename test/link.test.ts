import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LineSplitter, ask } from '../src/link/link';
import { DemoLink, DEMOS } from '../src/link/demo';
import { kindOf } from '../src/devices';

test('LineSplitter joins pieces and splits on CRLF and LF', () => {
  const out: string[] = [];
  const s = new LineSplitter((l) => out.push(l));
  s.push('buscraft-1a, ser'); s.push('ial 42\r\n++'); s.push('x\n\nlast');
  assert.deepEqual(out, ['buscraft-1a, serial 42', '++x']);
});

test('demo BusCraft answers the craftcore commands and a reading', async () => {
  const l = new DemoLink(DEMOS[0]);
  await l.open();
  assert.match((await ask(l, '++id', { quietMs: 60 }))[0], /^buscraft-d3m0a1, serial \w+, fw-pico /);
  assert.equal((await ask(l, '++help', { quietMs: 60 })).length, 2);
  assert.match((await ask(l, '++wifi "Lab net" secret', { quietMs: 60 }))[0], /^wifi Lab net: up, /);
  await l.send('++addr 22'); await l.send('*IDN?');
  assert.equal((await ask(l, '++read', { quietMs: 60 }))[0], 'DEMO INSTRUMENTS,DMM 1,0,1.0');
  assert.match((await ask(l, '++read', { quietMs: 60 }))[0], /^\+1\.000\d\dE\+0$/);
  assert.match((await ask(l, '++nope', { quietMs: 60 }))[0], /^error: unknown command/);
});

test('demo ObdCraft decodes rpm request', async () => {
  const l = new DemoLink(DEMOS[1]);
  await l.open();
  assert.match((await ask(l, '++obd 01 0C', { quietMs: 60 }))[0], /^7E8 41 0C [0-9A-F]{2} [0-9A-F]{2}, ok 1$/);
});

test('kind comes from the name', () => {
  assert.equal(kindOf('BusCraft-1A2B3C').id, 'buscraft');
  assert.equal(kindOf('somethingelse-1').id, 'craft');
});
