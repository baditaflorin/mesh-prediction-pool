import { describe, expect, it } from "vitest";
import { nobodyWon, payoutsFor, type Stake } from "../../src/pool";

const bet = (peerId: string, side: "yes" | "no", amount: number): Stake => ({
  peerId,
  side,
  amount,
});
const sum = (ns: Iterable<number>) => [...ns].reduce((s, n) => s + n, 0);

describe("payoutsFor", () => {
  it("shares the other pile by stake", () => {
    const bets = [bet("a", "yes", 300), bet("b", "yes", 100), bet("b", "no", 200)];
    expect(Object.fromEntries(payoutsFor(bets, "yes"))).toEqual({ a: 450, b: 150 });
  });

  it("gives whole points and loses none in the rounding", () => {
    const bets = [bet("a", "yes", 1), bet("b", "yes", 1), bet("c", "yes", 1), bet("d", "no", 100)];
    expect(Object.fromEntries(payoutsFor(bets, "yes"))).toEqual({ a: 35, b: 34, c: 34 });
  });

  it("gives everybody the stake back when nobody bet on the winner", () => {
    const bets = [bet("a", "yes", 70), bet("b", "yes", 5), bet("a", "yes", 30)];
    expect(nobodyWon(bets, "no")).toBe(true);
    expect(Object.fromEntries(payoutsFor(bets, "no"))).toEqual({ a: 100, b: 5 });
  });

  it("pays nothing when there are no bets", () => {
    expect(nobodyWon([], "yes")).toBe(false);
    expect(payoutsFor([], "yes").size).toBe(0);
  });

  it("keeps the sum of all points after every one of 2,000 rounds", () => {
    // A small repeatable generator, so a failure can be looked at again.
    let seed = 20261225;
    const below = (n: number) => {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      return Math.floor((seed / 4294967296) * n);
    };
    const points = new Map(["a", "b", "c", "d", "e", "f"].map((id) => [id, 1000]));
    for (let round = 0; round < 2000; round++) {
      const bets: Stake[] = [];
      for (const id of points.keys()) {
        for (let k = below(3); k > 0; k--) {
          const amount = below(points.get(id)! + 1);
          if (amount === 0) continue;
          points.set(id, points.get(id)! - amount);
          bets.push(bet(id, below(4) ? "yes" : "no", amount));
        }
      }
      for (const [id, pay] of payoutsFor(bets, below(2) ? "yes" : "no")) {
        points.set(id, points.get(id)! + pay);
      }
      expect(sum(points.values())).toBe(6000);
      for (const n of points.values()) expect(Number.isInteger(n) && n >= 0).toBe(true);
    }
  });
});
