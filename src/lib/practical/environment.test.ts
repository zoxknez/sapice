import {describe, expect, it} from "vitest";
import {condensationScreen, measuredAirChanges} from "@/lib/practical/environment";

describe("measured environmental screening", () => {
  it("matches known Magnus examples and classifies measured surface temperature", () => {
    expect(condensationScreen(20, 50, 10)?.dewPointC).toBeCloseTo(9.26, 1);
    expect(condensationScreen(20, 50, 8)?.status).toBe("AT_OR_BELOW_DEW_POINT");
    expect(condensationScreen(20, 50, 10)?.status).toBe("NEAR_DEW_POINT");
    expect(condensationScreen(20, 50, 15)?.status).toBe("ABOVE_DEW_POINT");
    expect(condensationScreen(20, 100, 20)?.dewPointC).toBeCloseTo(20);
  });
  it("rejects non-finite, out-of-range and frost inputs", () => {
    for (const [air, rh, surface] of [[NaN,50,10],[20,0,10],[20,101,10],[20,50,-1],[-1,50,10],[61,50,10]]) expect(condensationScreen(air,rh,surface)).toBeNull();
  });
  it("converts measured flow, not a recommended ventilation rate", () => {
    expect(measuredAirChanges(12, 0.5)).toBe(24);
    expect(measuredAirChanges(0, 0.5)).toBe(0);
    expect(measuredAirChanges(12, 0)).toBeNull();
    expect(measuredAirChanges(-1, 1)).toBeNull();
  });
});
