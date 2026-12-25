// Who gets what when a question is answered. Pure: every phone works out the
// same points from the same bets, and nothing has to be written down twice.

export type Stake = { peerId: string; side: "yes" | "no"; amount: number };

/** True when there are bets, but none on the side that won. */
export function nobodyWon(bets: readonly Stake[], side: "yes" | "no"): boolean {
  return bets.length > 0 && !bets.some((b) => b.side === side);
}

/**
 * Points paid out for one question, whole numbers only. The winners get their
 * stake back and share the other pile by the size of their stakes. The few
 * points that are left after rounding down go, one each, to the largest
 * fractions. If nobody bet on the winning side, everybody gets the stake back.
 * So the payouts always add up to exactly what was bet.
 */
export function payoutsFor(bets: readonly Stake[], side: "yes" | "no"): Map<string, number> {
  const back = nobodyWon(bets, side);
  const stakes = new Map<string, number>();
  let pile = 0;
  for (const b of bets) {
    if (back || b.side === side) stakes.set(b.peerId, (stakes.get(b.peerId) ?? 0) + b.amount);
    else pile += b.amount;
  }
  const total = [...stakes.values()].reduce((s, n) => s + n, 0);
  const shares = [...stakes].map(([peerId, stake]) => ({
    peerId,
    pay: stake + Math.floor((stake * pile) / total),
    rest: (stake * pile) % total,
  }));
  let left = total + pile - shares.reduce((s, x) => s + x.pay, 0);
  shares.sort((a, b) => b.rest - a.rest || (a.peerId < b.peerId ? -1 : 1));
  return new Map(shares.map(({ peerId, pay }) => [peerId, left-- > 0 ? pay + 1 : pay]));
}
