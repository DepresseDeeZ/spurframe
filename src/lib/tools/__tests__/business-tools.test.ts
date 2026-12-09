import { describe, expect, it } from "vitest";
import { BUSINESS_ALIAS_SLUGS, BUSINESS_TOOLS } from "@/lib/tools/business-registry";
import { getToolsByCategory } from "@/lib/tools/registry";
import { amountInWords, calculateBusinessTool } from "@/lib/tools/business-calculations";
import { createCode39Svg } from "@/components/tools/impl/BusinessSpecialTools";

describe("JellyKit Business tool set", () => {
  it("exposes all 32 category tools while retaining the existing local margin tool", () => {
    expect(BUSINESS_TOOLS).toHaveLength(30);
    expect(BUSINESS_ALIAS_SLUGS).toEqual(["qr-generator", "utm-builder"]);
    expect(getToolsByCategory("business")).toHaveLength(33);
  });

  it("calculates margin and handles zero-contribution break-even cases", () => {
    expect(
      calculateBusinessTool("profit-margin", { price: 120, cost: 72, quantity: 25 }),
    ).toEqual([
      { label: "Revenue", value: 3000 },
      { label: "Total cost", value: 1800 },
      { label: "Gross profit", value: 1200 },
      { label: "Gross margin", value: 40, suffix: "%" },
    ]);

    expect(
      calculateBusinessTool("break-even-calculator", {
        fixedCosts: 5000,
        price: 40,
        variableCost: 40,
      })[1],
    ).toEqual({ label: "Break-even units", value: "Not reachable" });
  });

  it("uses the zero-interest mortgage formula and spells currency amounts", () => {
    expect(
      calculateBusinessTool("mortgage-calculator", {
        principal: 120000,
        annualRate: 0,
        years: 10,
      })[0],
    ).toEqual({ label: "Monthly payment", value: 1000 });
    expect(amountInWords(1200.05)).toBe("one thousand two hundred dollars and five cents");
    expect(amountInWords(1.01)).toBe("one dollar and one cent");
    expect(amountInWords(-1)).toBeNull();
  });

  it("generates Code 39 only for its supported character set", () => {
    expect(createCode39Svg("spur-39")).toContain("<svg");
    expect(createCode39Svg("bad_value")).toBeNull();
    expect(createCode39Svg("")).toBeNull();
  });
});
