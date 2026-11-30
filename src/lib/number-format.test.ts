import {describe, expect, it} from "vitest";
import {formatDecimal} from "@/lib/number-format";

describe("formatDecimal", () => {
  it("uses a decimal comma in Serbian and a point in English", () => {
    expect(formatDecimal(0.256, 2, "sr")).toBe("0,26");
    expect(formatDecimal(0.256, 2, "en")).toBe("0.26");
  });

  it("matches toFixed in English, without thousands grouping", () => {
    for (const value of [0, 1.05, 12.5, 1234.567, 98765.4321]) {
      expect(formatDecimal(value, 1, "en")).toBe(value.toFixed(1));
      expect(formatDecimal(value, 2, "en")).toBe(value.toFixed(2));
    }
    expect(formatDecimal(1234.5, 1, "sr")).toBe("1234,5");
  });

  it("never shows a negative zero", () => {
    expect(formatDecimal(-0.001, 2, "sr")).toBe("0,00");
  });
});
