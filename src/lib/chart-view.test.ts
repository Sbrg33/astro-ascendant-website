import { describe, expect, test } from "bun:test";
import { castChart, TEST_BIRTHS } from "@/server/test-charts";
import { ALL_DIVISIONS } from "./chart";
import {
  buildDivisionView,
  divisionTitle,
  isNorthIndianKendra,
  NORTH_INDIAN_HOUSE_CENTERS,
  northIndianHouses,
  VARGAS,
  vargaCaption,
} from "./chart-view";
import { SIGNS } from "./zodiac";

describe("North Indian chart", () => {
  test("has a label centre for each of the twelve houses, kendras on the cross", () => {
    expect(Object.keys(NORTH_INDIAN_HOUSE_CENTERS).map(Number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect([1, 4, 7, 10].every(isNorthIndianKendra)).toBe(true);
    expect([2, 3, 5, 6, 8, 9, 11, 12].some(isNorthIndianKendra)).toBe(false);
  });

  test("puts the lagna sign in house 1 and every planet in its own sign", async () => {
    for (const birth of TEST_BIRTHS) {
      const result = await castChart(birth);
      for (const division of result.divisions) {
        const view = buildDivisionView({ lagna: result.lagna, division });
        const houses = northIndianHouses(view);

        expect(houses.map((entry) => entry.house)).toEqual([
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
        ]);
        expect(houses[0].cell.sign).toBe(view.lagnaSign);
        expect(houses[0].cell.occupants[0]?.isLagna).toBe(true);
        // Signs run forward from the lagna, one per house, numbered 1 (Aries) to 12.
        const lagnaIndex = SIGNS.indexOf(view.lagnaSign as (typeof SIGNS)[number]);
        houses.forEach((entry, offset) => {
          expect(entry.signNumber).toBe(((lagnaIndex + offset) % 12) + 1);
          expect(entry.cell.sign).toBe(SIGNS[entry.signNumber - 1]);
        });
        // The same occupants as the South Indian cells, only rearranged.
        const count = (cells: { occupants: unknown[] }[]) =>
          cells.reduce((total, cell) => total + cell.occupants.length, 0);
        expect(count(houses.map((entry) => entry.cell))).toBe(count(view.cells));
      }
    }
  }, 60_000);
});

describe("vargas", () => {
  test("names every division the server calculates, in the same order", () => {
    expect(VARGAS.map((varga) => varga.division)).toEqual([...ALL_DIVISIONS]);
    expect(divisionTitle(10)).toBe("Dashamsha");
    expect(divisionTitle(60)).toBe("Shashtiamsha");
    expect(divisionTitle(5)).toBe("D5");
  });

  test("warns about birth-time accuracy only on the fine vargas", () => {
    const warned = VARGAS.filter((varga) => vargaCaption(varga).includes("accurate to the minute"));
    expect(warned.map((varga) => varga.division)).toEqual([20, 24, 27, 30, 40, 45, 60]);
  });
});
