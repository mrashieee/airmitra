import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hourlySeries, weeklySummary } from '../lib/history.ts';

const at = (msAgo) => new Date(Date.now() - msAgo).toISOString();
const entry = (msAgo, aqi) => ({ at: at(msAgo), aqi, band: 'moderate', source: 'ground' });

test('hourlySeries returns 24 IST-hour slots, latest per hour', () => {
  // Fixed now (10:15 IST) so hour buckets never depend on the wall clock.
  const now = new Date('2027-01-01T10:15:00+05:30');
  const atFixed = (msAgo, aqi) => ({
    at: new Date(now.getTime() - msAgo).toISOString(),
    aqi,
    band: 'moderate',
    source: 'ground',
  });
  const entries = [atFixed(90 * 60000, 200), atFixed(30 * 60000, 120), atFixed(25 * 3600000, 999)];
  const slots = hourlySeries(entries, now);
  assert.equal(slots.length, 24);
  // 10:15 now → current IST hour slot (10:00) is empty; 09:45 is slot 22, 08:45 is slot 21.
  assert.equal(slots[23].entry, null);
  assert.equal(slots[22].entry?.aqi, 120);
  assert.equal(slots[21].entry?.aqi, 200);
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
