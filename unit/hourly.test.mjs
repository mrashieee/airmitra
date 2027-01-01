import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hourlySeries, weeklySummary } from '../lib/history.ts';

const at = (msAgo) => new Date(Date.now() - msAgo).toISOString();
const entry = (msAgo, aqi) => ({ at: at(msAgo), aqi, band: 'moderate', source: 'ground' });

test('hourlySeries returns 24 IST-hour slots, latest per hour', () => {
  const entries = [entry(90 * 60000, 200), entry(30 * 60000, 120), entry(25 * 3600000, 999)];
  const slots = hourlySeries(entries);
  assert.equal(slots.length, 24);
  assert.equal(slots[23].entry?.aqi, 120);
  assert.equal(slots[22].entry?.aqi, 200);
  assert.equal(slots[0].entry, null);
  assert.match(slots[23].label, /^\d{2}:00$/);
});

test('hourlySeries ignores entries older than 24 hours', () => {
  const slots = hourlySeries([entry(30 * 3600000, 300)]);
  assert.ok(slots.every((s) => s.entry === null));
});

test('weeklySummary best/worst hour across the week', () => {
  const entries = [
    entry(2 * 86400000, 90),
    entry(30 * 3600000, 260),
    entry(3600000, 150),
  ];
  const s = weeklySummary(entries);
  assert.ok(s);
  assert.equal(s.bestHour.aqi, 90);
  assert.equal(s.worstHour.aqi, 260);
});
