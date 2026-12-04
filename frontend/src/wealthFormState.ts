import type { Asset, Snapshot } from "./domain";

const amountFormat = new Intl.NumberFormat("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 8 });

export function typedAmount(amount: string) {
  return amountFormat.format(Number(amount));
}

export function displayedBalance(asset: Asset, lastDay: string | undefined) {
  return !asset.is_active || asset.latest?.day === lastDay ? asset.latest : null;
}

// Only the latest earlier state carries over, so an asset it left out stays without an amount.
export function earlierState(snapshots: Snapshot[], day: string, editing?: Snapshot) {
  const earlier = snapshots.filter((snapshot) => snapshot.day < day && snapshot.id !== editing?.id);
  const base = earlier.at(-1);
  return { earlier, base, balances: new Map((base?.balances ?? []).map((balance) => [balance.asset_id, balance])) };
}

export function snapshotEntries(snapshot?: Snapshot): Record<number, string> {
  return Object.fromEntries((snapshot?.balances ?? []).map((balance) => [balance.asset_id, typedAmount(balance.amount)]));
}

export function snapshotRate(day: string, currency: string, editing?: Snapshot) {
  return editing?.day === day ? (editing.rates[currency] ?? "").replace(".", ",") : "";
}
