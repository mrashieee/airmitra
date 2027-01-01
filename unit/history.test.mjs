import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeklySummary } from '../lib/history.ts';

const entry = (daysAgo, aqi) => ({
  at: new Date(Date.now() - daysAgo * 86400000).toISOString(),
  aqi,
  band: aqi <= 100 ? 'satisfactory' : aqi <= 200 ? 'moderate' : 'poor',
  source: 'ground',
});

test('weeklySummary finds best/worst day and week averages', () => {
  const now = new Date();
  const entries = [entry(13, 300), entry(12, 280), entry(10, 260), entry(5, 95), entry(3, 180), entry(1, 283)];
  const s = weeklySummary(entries, now);
  assert.ok(s);
  assert.equal(s.best.aqi, 95);
  assert.equal(s.worst.aqi, 283);
  assert.equal(s.days, 3);
  assert.equal(s.avg, 186);
  assert.equal(s.prevAvg, 280);
});

test('weeklySummary returns null with fewer than two days this week', () => {
  assert.equal(weeklySummary([entry(0, 120)], new Date()), null);
  assert.equal(weeklySummary([], new Date()), null);
});

test('weeklySummary prevAvg is null without last-week data', () => {
  const s = weeklySummary([entry(1, 100), entry(3, 150)], new Date());
  assert.ok(s);
  assert.equal(s.prevAvg, null);
  assert.equal(s.best.aqi, 100);
});

test('weeklySummary uses the latest entry per day', () => {
  const morning = { at: new Date(Date.now() - 86400000).toISOString(), aqi: 100, band: 'satisfactory', source: 'ground' };
  const evening = { at: new Date(Date.now() - 3600000).toISOString(), aqi: 250, band: 'poor', source: 'ground' };
  const s = weeklySummary([morning, evening, entry(2, 90)], new Date());
  assert.ok(s);
  assert.equal(s.worst.aqi, 250);
  assert.equal(s.best.aqi, 90);
});
