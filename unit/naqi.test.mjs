import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandFor, comfortWindows, subIndex, usAqiForPm25 } from '../lib/air/naqi.ts';

test('bandFor edges follow CPCB NAQI ranges', () => {
  assert.equal(bandFor(0).key, 'good');
  assert.equal(bandFor(50).key, 'good');
  assert.equal(bandFor(51).key, 'satisfactory');
  assert.equal(bandFor(100).key, 'satisfactory');
  assert.equal(bandFor(101).key, 'moderate');
  assert.equal(bandFor(200).key, 'moderate');
  assert.equal(bandFor(201).key, 'poor');
  assert.equal(bandFor(300).key, 'poor');
  assert.equal(bandFor(301).key, 'veryPoor');
  assert.equal(bandFor(401).key, 'severe');
  assert.equal(bandFor(500).key, 'severe');
});

test('subIndex interpolates PM2.5 breakpoints', () => {
  assert.equal(subIndex('pm25', 0), 0);
  assert.equal(subIndex('pm25', 30), 50);
  assert.equal(subIndex('pm25', 60), 100);
  assert.equal(subIndex('pm25', 90), 200);
  assert.equal(subIndex('pm25', 250), 400);
  assert.equal(subIndex('pm25', -1), null);
});

test('comfortWindows returns static windows per band group', () => {
  assert.deepEqual(comfortWindows('good'), { best: '6–9 AM', avoid: '12–4 PM' });
  assert.equal(comfortWindows('moderate').best, '11 AM–4 PM');
  assert.equal(comfortWindows('severe').best, '11 AM–4 PM');
});

test('usAqiForPm25 uses US EPA breakpoints', () => {
  assert.equal(usAqiForPm25(12), 50);
  assert.equal(usAqiForPm25(35.4), 100);
  assert.equal(usAqiForPm25(undefined), null);
});
