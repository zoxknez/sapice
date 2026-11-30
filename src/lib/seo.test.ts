import {describe, expect, it} from "vitest";
import {metaDescription, resolveSiteUrl} from "@/lib/seo";

describe("site URL resolution", () => {
  it("uses the www host for production when no override is configured", () => {
    expect(resolveSiteUrl({environment: "production", publicSiteUrl: null}))
      .toBe("https://www.sapice.space");
  });

  it("preserves an explicit site URL override and strips trailing slashes", () => {
    expect(resolveSiteUrl({environment: "production", publicSiteUrl: "https://preview.sapice.space///"}))
      .toBe("https://preview.sapice.space");
  });

  it("keeps localhost as the development default", () => {
    expect(resolveSiteUrl({environment: "development", publicSiteUrl: null}))
      .toBe("http://localhost:3000");
  });
});

describe("meta descriptions", () => {
  it("keeps short text unchanged and collapses whitespace", () => {
    expect(metaDescription("  Kratak   opis. ")).toBe("Kratak opis.");
  });

  it("shortens long text at a word boundary within the limit", () => {
    const text = "Reč ".repeat(80);
    const result = metaDescription(text);
    expect(result.length).toBeLessThanOrEqual(160);
    expect(result.endsWith("Reč…")).toBe(true);
  });

  it("keeps the distinguishing suffix intact", () => {
    const result = metaDescription("word ".repeat(60), "600 × 500 × 450 mm.");
    expect(result.length).toBeLessThanOrEqual(160);
    expect(result.endsWith("… 600 × 500 × 450 mm.")).toBe(true);
  });
});
