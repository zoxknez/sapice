/**
 * Screening from measured values, not a hygrothermal or ventilation design model.
 * NPL Magnus equation (liquid water), https://www.npl.co.uk/resources/q-a/dew-point-and-relative-humidity
 * Restrict to above-freezing surfaces and moderate temperatures; no frost prediction.
 */
export function condensationScreen(airC: number, relativeHumidity: number, surfaceC: number) {
  if (![airC, relativeHumidity, surfaceC].every(Number.isFinite) || airC < 0 || airC > 60 || surfaceC < 0 || surfaceC > 60 || relativeHumidity <= 0 || relativeHumidity > 100) return null;
  const gamma = Math.log(relativeHumidity / 100) + 17.62 * airC / (243.12 + airC);
  const dewPointC = 243.12 * gamma / (17.62 - gamma);
  if (dewPointC < -45) return null;
  const marginC = surfaceC - dewPointC;
  return {dewPointC, marginC, status: marginC <= 0 ? "AT_OR_BELOW_DEW_POINT" as const : marginC <= 2 ? "NEAR_DEW_POINT" as const : "ABOVE_DEW_POINT" as const};
}

/** ACH is only a conversion of independently measured/known flow and volume, not a target. */
export function measuredAirChanges(flowM3h: number, volumeM3: number): number | null {
  if (!Number.isFinite(flowM3h) || !Number.isFinite(volumeM3) || flowM3h < 0 || volumeM3 <= 0) return null;
  const result = flowM3h / volumeM3;
  return Number.isFinite(result) ? result : null;
}
