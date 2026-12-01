import { describe, expect, it } from "vitest";
import {
  calculatePlatformFee,
  computeCharge,
  divideRoundHalfUp,
  prorateRefund,
  splitShares,
} from "./fees";

describe("divideRoundHalfUp", () => {
  it("rounds exact halves up", () => {
    expect(divideRoundHalfUp(1, 2)).toBe(1); // 0.5 -> 1
    expect(divideRoundHalfUp(3, 2)).toBe(2); // 1.5 -> 2
    expect(divideRoundHalfUp(5, 2)).toBe(3); // 2.5 -> 3
  });

  it("rounds below half down and above half up", () => {
    expect(divideRoundHalfUp(4, 10)).toBe(0); // 0.4
    expect(divideRoundHalfUp(6, 10)).toBe(1); // 0.6
    expect(divideRoundHalfUp(14, 10)).toBe(1); // 1.4
    expect(divideRoundHalfUp(15, 10)).toBe(2); // 1.5
  });

  it("is exact for large integers where floating point would drift", () => {
    expect(divideRoundHalfUp(999_999_999 * 600, 10_000)).toBe(60_000_000);
    expect(divideRoundHalfUp(12_345_678_901, 3)).toBe(4_115_226_300);
  });

  it("handles zero numerator", () => {
    expect(divideRoundHalfUp(0, 7)).toBe(0);
  });

  it("rejects zero or negative denominators and negative numerators", () => {
    expect(() => divideRoundHalfUp(1, 0)).toThrow(RangeError);
    expect(() => divideRoundHalfUp(1, -1)).toThrow(RangeError);
    expect(() => divideRoundHalfUp(-1, 1)).toThrow(RangeError);
    expect(() => divideRoundHalfUp(1.5, 1)).toThrow(RangeError);
  });
});

describe("calculatePlatformFee", () => {
  it("computes 6% of round amounts exactly", () => {
    expect(calculatePlatformFee(150_000, 600)).toBe(9_000); // $1,500 -> $90
    expect(calculatePlatformFee(200_000, 600)).toBe(12_000);
    expect(calculatePlatformFee(100, 600)).toBe(6);
  });

  it("rounds half up at the cent boundary", () => {
    expect(calculatePlatformFee(125, 600)).toBe(8); // 7.5 -> 8
    expect(calculatePlatformFee(375, 600)).toBe(23); // 22.5 -> 23
    expect(calculatePlatformFee(1, 5_000)).toBe(1); // 0.5 -> 1
  });

  it("rounds down below the half cent", () => {
    expect(calculatePlatformFee(124, 600)).toBe(7); // 7.44
    expect(calculatePlatformFee(1, 600)).toBe(0); // 0.06
    expect(calculatePlatformFee(8, 600)).toBe(0); // 0.48
    expect(calculatePlatformFee(9, 600)).toBe(1); // 0.54
  });

  it("supports other fee rates and zero", () => {
    expect(calculatePlatformFee(150_000, 0)).toBe(0);
    expect(calculatePlatformFee(150_000, 1_000)).toBe(15_000);
    expect(calculatePlatformFee(150_000, 10_000)).toBe(150_000);
    expect(calculatePlatformFee(0, 600)).toBe(0);
  });

  it("rejects negative or fractional inputs", () => {
    expect(() => calculatePlatformFee(-1, 600)).toThrow(RangeError);
    expect(() => calculatePlatformFee(100, -1)).toThrow(RangeError);
    expect(() => calculatePlatformFee(100.5, 600)).toThrow(RangeError);
    expect(() => calculatePlatformFee(100, 6.5)).toThrow(RangeError);
  });
});

describe("computeCharge", () => {
  it("charges base + fee with no stipend", () => {
    expect(computeCharge({ baseCents: 150_000, feeBps: 600 })).toEqual({
      baseCents: 150_000,
      platformFeeCents: 9_000,
      stipendAppliedCents: 0,
      chargedAmountCents: 159_000,
      hostAmountCents: 150_000,
    });
  });

  it("applies a partial stipend against the gross", () => {
    expect(
      computeCharge({ baseCents: 150_000, feeBps: 600, stipendAvailableCents: 100_000 }),
    ).toEqual({
      baseCents: 150_000,
      platformFeeCents: 9_000,
      stipendAppliedCents: 100_000,
      chargedAmountCents: 59_000,
      hostAmountCents: 150_000,
    });
  });

  it("caps the stipend at the gross and charges zero when fully covered", () => {
    const result = computeCharge({
      baseCents: 150_000,
      feeBps: 600,
      stipendAvailableCents: 500_000,
    });
    expect(result.stipendAppliedCents).toBe(159_000);
    expect(result.chargedAmountCents).toBe(0);
    expect(result.hostAmountCents).toBe(150_000);
  });

  it("covers exactly the gross with no remainder", () => {
    const result = computeCharge({
      baseCents: 150_000,
      feeBps: 600,
      stipendAvailableCents: 159_000,
    });
    expect(result.stipendAppliedCents).toBe(159_000);
    expect(result.chargedAmountCents).toBe(0);
  });

  it("host amount never changes with the stipend or the fee", () => {
    for (const stipend of [0, 1, 50_000, 999_999]) {
      for (const bps of [0, 600, 1_000]) {
        expect(
          computeCharge({ baseCents: 123_456, feeBps: bps, stipendAvailableCents: stipend })
            .hostAmountCents,
        ).toBe(123_456);
      }
    }
  });

  it("satisfies base + fee - stipend = charged for every case", () => {
    const cases = [
      { baseCents: 1, feeBps: 600, stipendAvailableCents: 0 },
      { baseCents: 125, feeBps: 600, stipendAvailableCents: 3 },
      { baseCents: 99_999, feeBps: 750, stipendAvailableCents: 20_000 },
      { baseCents: 0, feeBps: 600, stipendAvailableCents: 100 },
    ];
    for (const c of cases) {
      const r = computeCharge(c);
      expect(r.baseCents + r.platformFeeCents - r.stipendAppliedCents).toBe(r.chargedAmountCents);
      expect(r.chargedAmountCents).toBeGreaterThanOrEqual(0);
    }
  });

  it("rejects a negative stipend", () => {
    expect(() => computeCharge({ baseCents: 100, feeBps: 600, stipendAvailableCents: -1 })).toThrow(
      RangeError,
    );
  });
});

describe("splitShares", () => {
  it("splits evenly when divisible", () => {
    expect(splitShares(300_000, 3)).toEqual([100_000, 100_000, 100_000]);
    expect(splitShares(100, 1)).toEqual([100]);
  });

  it("gives all remainder cents to index 0", () => {
    expect(splitShares(100, 3)).toEqual([34, 33, 33]);
    expect(splitShares(101, 3)).toEqual([35, 33, 33]);
    expect(splitShares(1, 4)).toEqual([1, 0, 0, 0]);
    expect(splitShares(350_001, 4)).toEqual([87_501, 87_500, 87_500, 87_500]);
  });

  it("always sums exactly to the total", () => {
    for (let total = 0; total < 200; total++) {
      for (let n = 1; n <= 7; n++) {
        const shares = splitShares(total, n);
        expect(shares).toHaveLength(n);
        expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
        const first = shares[0] ?? 0;
        for (const s of shares.slice(1)) {
          expect(first - s).toBeGreaterThanOrEqual(0);
          expect(first - s).toBeLessThan(n);
        }
      }
    }
  });

  it("handles zero total", () => {
    expect(splitShares(0, 3)).toEqual([0, 0, 0]);
  });

  it("rejects invalid member counts and totals", () => {
    expect(() => splitShares(100, 0)).toThrow(RangeError);
    expect(() => splitShares(100, -1)).toThrow(RangeError);
    expect(() => splitShares(100, 1.5)).toThrow(RangeError);
    expect(() => splitShares(-100, 2)).toThrow(RangeError);
  });
});

describe("prorateRefund", () => {
  const june = { monthlyCents: 150_000, periodStart: "2026-06-01", periodEnd: "2026-07-01" };

  it("refunds unused days of a 30-day month", () => {
    // Leaves on June 16: 15 unused days of 30 = half.
    expect(prorateRefund({ ...june, refundFrom: "2026-06-16" })).toEqual({
      daysInPeriod: 30,
      refundDays: 15,
      refundCents: 75_000,
      retainedCents: 75_000,
    });
  });

  it("rounds half up on odd amounts", () => {
    // 1 of 30 days of $1,000.01: 100001/30 = 3333.366 -> 3333
    expect(
      prorateRefund({ ...june, monthlyCents: 100_001, refundFrom: "2026-06-30" }).refundCents,
    ).toBe(3_333);
    // 15 of 30 days of 1 cent: 0.5 -> 1
    expect(prorateRefund({ ...june, monthlyCents: 1, refundFrom: "2026-06-16" }).refundCents).toBe(
      1,
    );
    // 14 of 30 days of 1 cent: 0.466 -> 0
    expect(prorateRefund({ ...june, monthlyCents: 1, refundFrom: "2026-06-17" }).refundCents).toBe(
      0,
    );
  });

  it("uses the actual period length (31-day month, leap February)", () => {
    const july = prorateRefund({
      monthlyCents: 155_000,
      periodStart: "2026-07-01",
      periodEnd: "2026-08-01",
      refundFrom: "2026-07-02",
    });
    expect(july.daysInPeriod).toBe(31);
    expect(july.refundDays).toBe(30);
    expect(july.refundCents).toBe(150_000);

    const feb = prorateRefund({
      monthlyCents: 29_000,
      periodStart: "2028-02-01",
      periodEnd: "2028-03-01",
      refundFrom: "2028-02-02",
    });
    expect(feb.daysInPeriod).toBe(29);
    expect(feb.refundCents).toBe(28_000);
  });

  it("refunds everything when refundFrom is on or before the period start", () => {
    expect(prorateRefund({ ...june, refundFrom: "2026-06-01" }).refundCents).toBe(150_000);
    expect(prorateRefund({ ...june, refundFrom: "2026-05-01" }).refundCents).toBe(150_000);
    expect(prorateRefund({ ...june, refundFrom: "2026-05-01" }).refundDays).toBe(30);
  });

  it("refunds nothing when refundFrom is on or after the period end", () => {
    expect(prorateRefund({ ...june, refundFrom: "2026-07-01" }).refundCents).toBe(0);
    expect(prorateRefund({ ...june, refundFrom: "2026-09-01" })).toMatchObject({
      refundDays: 0,
      refundCents: 0,
      retainedCents: 150_000,
    });
  });

  it("refund + retained always equals the monthly amount", () => {
    for (let day = 1; day <= 30; day++) {
      const refundFrom = `2026-06-${day.toString().padStart(2, "0")}`;
      const r = prorateRefund({ ...june, monthlyCents: 123_457, refundFrom });
      expect(r.refundCents + r.retainedCents).toBe(123_457);
    }
  });

  it("rejects an empty or inverted period", () => {
    expect(() =>
      prorateRefund({ ...june, periodEnd: "2026-06-01", refundFrom: "2026-06-01" }),
    ).toThrow(RangeError);
    expect(() =>
      prorateRefund({ ...june, periodEnd: "2026-05-01", refundFrom: "2026-06-01" }),
    ).toThrow(RangeError);
  });
});
