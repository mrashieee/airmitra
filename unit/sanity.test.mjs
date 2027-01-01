import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flagSuspectStations } from '../lib/air/sanity.ts';

const S = (aqi, pm25) => ({ aqi, pm25 });

test('consensus outlier is flagged and excluded', () => {
  const stations = [S(280, 120), S(270, 115), S(260, 110), S(250, 105), S(20, 8)];
  const flags = flagSuspectStations(stations);
  assert.deepEqual(flags.map(f => f.flagged), [null, null, null, null, 'outlier']);
  assert.deepEqual(flags.map(f => f.excluded), [false, false, false, false, true]);
});

test('spread-out stations with no consensus are kept', () => {
  const stations = [S(100, 40), S(180, 80), S(260, 120), S(340, 160)];
  const flags = flagSuspectStations(stations);
  assert.ok(flags.every(f => f.flagged === null && !f.excluded));
});

test('two stations are never flagged (ambiguous)', () => {
  const flags = flagSuspectStations([S(100, 40), S(300, 140)]);
  assert.ok(flags.every(f => f.flagged === null));
});

test('tight range is kept', () => {
  const flags = flagSuspectStations([S(150, 60), S(165, 65), S(140, 55), S(158, 62)]);
  assert.ok(flags.every(f => f.flagged === null));
});

test('zero AQI and zero PM are impossible', () => {
  const flags = flagSuspectStations([
    { aqi: 0, pm25: 0, pm10: 0 },
    { aqi: 200, pm25: 90 },
    { aqi: 210, pm25: 95 },
  ]);
  assert.equal(flags[0].flagged, 'impossible');
  assert.equal(flags[0].excluded, true);
  assert.equal(flags[1].flagged, null);
});

test('zero PM with healthy AQI from other pollutants is impossible', () => {
  const flags = flagSuspectStations([{ aqi: 80, pm25: 0, pm10: 0 }]);
  assert.equal(flags[0].flagged, 'impossible');
});

test('negative AQI is impossible', () => {
  const flags = flagSuspectStations([{ aqi: -5 }]);
  assert.equal(flags[0].flagged, 'impossible');
});
