import { describe, expect, it } from "vitest";
import { hasFalseSum } from "./arithmetic";

describe("hasFalseSum", () => {
  it.each([
    "Finally, add the two parts together: 2/5 + 5/6 = 7/11. ",
    "so (1/2) + (1/3) = 2/5.",
    "2x = 11 - 5 = 7",
    "Multiply: 2(3 + 4) = 10",
    "This gives 3^2 + 1 = 7, so x = 7.",
    "sqrt(9) + 1 = 5",
    "7/3 = 2.5",
    "6 − 9 = 3",
    "x = 4, and 2 × 4 = 6",
  ])("catches %s", (s) => expect(hasFalseSum(s)).toBe(true));

  it.each([
    "2/5 + 5/6 = 37/30",
    "2/5 = 6/15 and 1/3 = 5/15.",
    "2x = 11 - 5 = 6",
    "(2)(3) = 6",
    "1/3 = 0.33",
    "0.5 * 9.81 * 3^2 = 44",
    "2/3 = 0.66 or 2/3 = 0.67",
    "Add the fractions: 3/6 + 2/6 = 5/6. 2 is not a factor of 5.",
  ])("accepts %s", (s) => expect(hasFalseSum(s)).toBe(false));

  // Anything it can't read for certain must pass: a false alarm throws away a good puzzle.
  it.each([
    "x + 2 = 5",
    "3x - 4 = 11",
    "x^2 = 9",
    "f(2) = 7",
    "f(2 + 1) = 7",
    "2 + 3 = 5x",
    "4 + 1 = 2 + x",
    "log base 2 of 4 * 2 = 3",
    "3 times 4 + 2 = 14",
    "1/2 = 50%",
    "7/2 = 3 1/2",
    "7/2 = 3 remainder 1",
    "7 + 8 = 3 (mod 12)",
    "1,200 + 300 = 1,500",
    "3 + 4 != 8",
    "3 + 4 <= 8",
    "-2^2 = 4",
    "6/2(1 + 2) = 9",
    "sin(30) = 1/2",
    "2 * 3! = 12",
    "1/0 = 5",
    "The integral of 2x is x^2 + C",
    "",
  ])("leaves %s alone", (s) => expect(hasFalseSum(s)).toBe(false));
});
