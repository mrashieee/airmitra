export type StationFlag = "impossible" | "outlier";

export type SanityStation = {
  aqi: number;
  pm25?: number;
  pm10?: number;
};

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function isImpossible(station: SanityStation): boolean {
  if (!Number.isFinite(station.aqi) || station.aqi <= 0) return true;
  const pmReported =
    typeof station.pm25 === "number" || typeof station.pm10 === "number";
  return (
    pmReported &&
    (station.pm25 === undefined || station.pm25 <= 0) &&
    (station.pm10 === undefined || station.pm10 <= 0)
  );
}

function hasConsensusOutlier(
  stations: SanityStation[],
  index: number,
): boolean {
  if (stations.length < 4) return false;
  const others = stations.filter((_, i) => i !== index);
  if (others.length < 3) return false;
  const othersMedian = median(others.map((station) => station.aqi));
  const agreeing = others.filter(
    (station) => Math.abs(station.aqi - othersMedian) <= 50,
  ).length;
  if (agreeing < 2) return false;
  return Math.abs(stations[index].aqi - othersMedian) >= 150;
}

/**
 * Flags suspect stations without deleting them. A station is held out of a
 * median only when its reading is physically impossible, or when at least
 * three other stations establish a consensus (two or more within 50 AQI of
 * their median) and this station is at least 150 AQI away from it. Genuine
 * local variation below those bounds is never excluded.
 */
export function flagSuspectStations(stations: SanityStation[]): Array<{
  flagged: StationFlag | null;
  excluded: boolean;
}> {
  return stations.map((station, index) => {
    if (isImpossible(station)) {
      return { flagged: "impossible" as const, excluded: true };
    }
    if (hasConsensusOutlier(stations, index)) {
      return { flagged: "outlier" as const, excluded: true };
    }
    return { flagged: null, excluded: false };
  });
}
