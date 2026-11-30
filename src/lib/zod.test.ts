import {describe, expect, it} from "vitest";
import {z} from "@/lib/zod";

describe("shared zod instance", () => {
  it("runs without JIT so strict CSP pages never probe eval", () => {
    expect(z.config().jitless).toBe(true);
    expect(z.object({a: z.number()}).safeParse({a: 1}).success).toBe(true);
  });
});
