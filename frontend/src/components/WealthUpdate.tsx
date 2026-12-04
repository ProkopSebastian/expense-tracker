import * as Dialog from "@radix-ui/react-dialog";
import * as Tooltip from "@radix-ui/react-tooltip";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import { Check, Coins, Equal, Plus, X } from "lucide-react";
import type { Asset, AssetKind, Snapshot } from "../domain";
import { request, useAction, useResource } from "../hooks";
import { dayLabel, money } from "../api";
import { CurrencyInput, Notice } from "./Forms";
import Hint from "./Hint";
import Sparkline from "./Sparkline";
import { ASSET_KINDS, KIND_ORDER, KIND_STYLE, byKindThenValue, isNumber, normalize } from "./WealthForms";
import { earlierState, snapshotEntries, snapshotRate, typedAmount } from "../wealthFormState";

export interface UpdateTarget {
  snapshot?: Snapshot;
  focus?: number;
  adding?: boolean;
}

const NEW_ASSET = { kind: "account" as AssetKind, name: "", currency: "PLN" };
const currencyNames = new Intl.DisplayNames(["pl"], { type: "currency" });
const tintOf = (asset: { kind: AssetKind }) => ({ "--tint": KIND_STYLE[asset.kind].color }) as CSSProperties;

function Change({ value, previous }: { value: number; previous?: Snapshot["balances"][number] }) {
  if (!previous) return <span className="text-muted">nowy</span>;
  const change = value - Number(previous.pln);
  if (Math.abs(change) < 0.005) return <span className="text-muted">bez zmian</span>;
  return (
    <span className={change > 0 ? "text-success" : "text-danger"}>
      {change > 0 ? "+" : ""}
      {money(change, "PLN")}
    </span>
  );
}

// A new state starts empty: every untouched field keeps the asset's previous amount.
// Correcting a saved state starts from its amounts, and an empty field leaves the asset out of it.
export default function WealthUpdate({
  assets,
  snapshots,
  target,
  onClose,
  onChanged,
}: {
  assets: Asset[];
  snapshots: Snapshot[];
  target: UpdateTarget;
  onClose: () => void;
  onChanged: () => void;
}) {
  // Updating again on a day that already has a state continues that state.
  const [opened] = useState(() => {
    const today = new Date().toLocaleDateString("en-CA");
    return target.snapshot ?? snapshots.find((item) => item.day === today) ?? { day: today };
  });
  const [snapshot, setSnapshot] = useState("id" in opened ? opened : undefined);
  const [day, setDay] = useState(opened.day);
  const [entries, setEntries] = useState(() => snapshotEntries(snapshot));
  const [rates, setRates] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState(target.adding ? NEW_ASSET : null);
  const [focus, setFocus] = useState<number>();
  const inputs = useRef(new Map<number, HTMLInputElement>());
  const rateInputs = useRef(new Map<string, HTMLInputElement>());
  const saveButton = useRef<HTMLButtonElement>(null);
  const draftRow = useRef<HTMLDivElement>(null);
  const returnFocus = useRef(document.activeElement as HTMLElement | null);
  const action = useAction(onChanged);
  const adding = useAction(onChanged);
  const busy = action.busy || adding.busy;

  const { earlier, base, balances: previous } = earlierState(snapshots, day, snapshot);
  const shown = assets
    .filter((asset) => asset.is_active || snapshot?.balances.some((balance) => balance.asset_id === asset.id))
    .sort(byKindThenValue);
  const done = (asset: Asset) => Boolean(entries[asset.id]?.trim());
  const amountOf = (asset: Asset) =>
    done(asset) ? normalize(entries[asset.id]) : snapshot ? null : (previous.get(asset.id)?.amount ?? null);
  const included = shown.filter((asset) => amountOf(asset) !== null);
  const currencies = [...new Set(included.map((asset) => asset.currency).filter((code) => code !== "PLN"))].sort();

  const ratesQuery = new URLSearchParams({ day });
  currencies.forEach((currency) => ratesQuery.append("currency", currency));
  const { data: fetched, placeholder } = useResource<{ rates: Record<string, { rate: string; day: string }> }>(
    day && currencies.length ? `/wealth/rates?${ratesQuery}` : null,
  );
  // Rates answered for a previous day must not stand in for the chosen one.
  const official = (currency: string) =>
    rates[currency] === undefined && !snapshotRate(day, currency, snapshot) && !placeholder
      ? fetched?.rates[currency]
      : undefined;
  const rateText = (currency: string) =>
    rates[currency] ?? (snapshotRate(day, currency, snapshot) || (official(currency)?.rate.replace(".", ",") ?? ""));
  const rateValid = (currency: string) => isNumber(rateText(currency)) && Number(normalize(rateText(currency))) > 0;
  const rateOf = (currency: string) => (currency === "PLN" ? 1 : Number(normalize(rateText(currency))));

  const amountValid = (asset: Asset) => !done(asset) || isNumber(entries[asset.id]);
  const valid = Boolean(day) && included.length > 0 && shown.every(amountValid) && currencies.every(rateValid);
  // Each line is rounded to grosze first, as the saved total is.
  const plnOf = (asset: Asset) => Math.round(Number(amountOf(asset) ?? 0) * rateOf(asset.currency) * 100) / 100;
  const total = included.reduce((sum, asset) => sum + plnOf(asset), 0);
  const change = base ? total - Number(base.total) : 0;

  useEffect(() => {
    const input = focus === undefined ? undefined : inputs.current.get(focus);
    if (!input) return;
    input.focus();
    input.scrollIntoView({ block: "nearest" });
    setFocus(undefined);
  }, [focus, assets]);

  function changeDay(value: string) {
    setDay(value);
    setRates({});
    // Picking a day that is already saved corrects that state instead of creating a second one.
    const next = snapshots.find((item) => item.day === value) ?? target.snapshot;
    if (next?.id !== snapshot?.id) {
      setSnapshot(next);
      setEntries(snapshotEntries(next));
    }
  }

  function keep(asset: Asset) {
    const before = previous.get(asset.id);
    if (before) setEntries((current) => ({ ...current, [asset.id]: typedAmount(before.amount) }));
  }

  // Enter walks through the amounts, then the rates, then to saving.
  function advance(event: KeyboardEvent<HTMLInputElement>, asset?: Asset) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (asset && !done(asset)) keep(asset);
    const order = [
      ...shown.map((item) => inputs.current.get(item.id)),
      ...currencies.map((currency) => rateInputs.current.get(currency)),
    ];
    (order[order.indexOf(event.currentTarget) + 1] ?? saveButton.current)?.focus();
  }

  async function addAsset() {
    if (!draft?.name.trim()) return;
    let created = 0;
    const ok = await adding.run(async () => {
      ({ id: created } = await request<{ id: number }>("/wealth/assets", "POST", {
        name: draft.name.trim(),
        kind: draft.kind,
        currency: draft.currency,
        institution: null,
      }));
    });
    if (ok) {
      setDraft(null);
      setFocus(created);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid) return;
    const entry = {
      day,
      balances: included.map((asset) => ({ asset_id: asset.id, amount: amountOf(asset) })),
      rates: Object.fromEntries(currencies.map((currency) => [currency, normalize(rateText(currency))])),
    };
    const ok = await action.run(() =>
      snapshot
        ? request(`/wealth/snapshots/${snapshot.id}`, "PUT", entry)
        : request("/wealth/snapshots", "POST", entry),
    );
    if (ok) onClose();
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && !busy && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in motion-reduce:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (target.adding) return;
            const first = shown.find((asset) => !done(asset)) ?? shown[0];
            (inputs.current.get(target.focus ?? first?.id ?? -1) ?? saveButton.current)?.focus();
          }}
          onEscapeKeyDown={(event) => {
            if (busy) event.preventDefault();
            else if (draft && draftRow.current?.contains(document.activeElement)) {
              event.preventDefault();
              setDraft(null);
            }
          }}
          onInteractOutside={(event) => busy && event.preventDefault()}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus.current?.focus();
          }}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(42.5rem,calc(100vw-2rem))] -translate-1/2 flex-col rounded-2xl border border-line bg-surface text-ink shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 motion-reduce:animate-none"
        >
          <Tooltip.Provider delayDuration={300}>
            <form onSubmit={save} className="flex min-h-0 flex-col">
              <header className="flex flex-wrap items-center gap-3 px-6 pt-4.5 pb-3.5">
                <Dialog.Title className="mr-auto text-[17px] font-semibold">
                  {snapshot ? "Stan majątku" : "Nowy stan majątku"}
                </Dialog.Title>
                <input
                  type="date"
                  required
                  aria-label="Stan na dzień"
                  value={day}
                  onChange={(event) => changeDay(event.target.value)}
                  className="h-9 rounded-lg border-0 bg-surface-muted px-2.5 py-0 tabular-nums"
                />
                <Dialog.Close
                  type="button"
                  aria-label="Zamknij"
                  disabled={busy}
                  className="grid size-8.5 place-items-center rounded-lg text-muted hover:bg-accent-soft"
                >
                  <X size={18} />
                </Dialog.Close>
              </header>
              <div className="mx-6 mb-1.5 flex h-1 gap-0.75" aria-hidden>
                {shown.map((asset) => (
                  <i
                    key={asset.id}
                    style={tintOf(asset)}
                    className={`flex-1 rounded-full transition-colors ${done(asset) ? "bg-(--tint)" : "bg-surface-muted"}`}
                  />
                ))}
              </div>
              <div className="flex min-h-0 flex-col gap-0.5 overflow-y-auto px-3 pt-1 pb-2">
                {shown.map((asset) => {
                  const Icon = KIND_STYLE[asset.kind].icon;
                  const before = previous.get(asset.id);
                  const filled = done(asset);
                  return (
                    <div
                      key={asset.id}
                      style={tintOf(asset)}
                      className={`grid h-13.5 shrink-0 grid-cols-[2.25rem_minmax(0,1fr)_11rem_2.25rem] items-center gap-2.5 rounded-xl px-2 transition-colors sm:grid-cols-[2.25rem_minmax(0,1fr)_11rem_7rem_2.25rem] ${filled ? "bg-tint" : ""}`}
                    >
                      <Icon size={19} className="justify-self-center text-(--tint)" />
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate font-medium">{asset.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {asset.institution ?? ASSET_KINDS[asset.kind]}
                        </span>
                      </span>
                      <label
                        className={`flex h-9.5 items-center gap-1.5 rounded-lg border bg-surface px-3 transition focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20 ${
                          !amountValid(asset)
                            ? "border-danger"
                            : filled
                              ? "border-[color-mix(in_srgb,var(--tint)_45%,var(--app-line))]"
                              : "border-line"
                        }`}
                      >
                        <input
                          ref={(element) => {
                            if (element) inputs.current.set(asset.id, element);
                            else inputs.current.delete(asset.id);
                          }}
                          inputMode="decimal"
                          aria-label={`Kwota: ${asset.name}`}
                          placeholder={before && !snapshot ? typedAmount(before.amount) : "—"}
                          value={entries[asset.id] ?? ""}
                          onChange={(event) => {
                            const text = event.target.value;
                            setEntries((current) => ({ ...current, [asset.id]: text }));
                          }}
                          onFocus={(event) => event.target.select()}
                          onKeyDown={(event) => advance(event, asset)}
                          className="min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-right font-medium tabular-nums placeholder:text-muted/70"
                        />
                        <span className="text-[13px] text-muted">{asset.currency === "PLN" ? "zł" : asset.currency}</span>
                      </label>
                      <span className="text-right text-[13px] tabular-nums max-sm:hidden">
                        {filled && amountValid(asset) && (asset.currency === "PLN" || rateValid(asset.currency)) && (
                          <Change value={plnOf(asset)} previous={before} />
                        )}
                      </span>
                      {filled ? (
                        <span
                          aria-hidden
                          className="grid size-8.5 place-items-center rounded-full bg-(--tint) text-white"
                        >
                          <Check size={16} />
                        </span>
                      ) : before && !snapshot ? (
                        <Hint label="Bez zmian">
                          <button
                            type="button"
                            aria-label={`Bez zmian: ${asset.name}`}
                            onClick={() => keep(asset)}
                            className="grid size-8.5 place-items-center rounded-full border-[1.5px] border-line text-muted transition-colors hover:border-(--tint) hover:text-(--tint)"
                          >
                            <Equal size={16} />
                          </button>
                        </Hint>
                      ) : (
                        <span />
                      )}
                    </div>
                  );
                })}
                {draft ? (
                  <div
                    ref={draftRow}
                    className="mt-2 grid shrink-0 grid-cols-[minmax(0,1fr)_6rem_auto] items-center gap-2 rounded-xl bg-surface-muted p-2 sm:grid-cols-[auto_minmax(0,1fr)_6rem_auto]"
                  >
                    <span className="flex max-sm:col-span-3" role="radiogroup" aria-label="Rodzaj składnika">
                      {KIND_ORDER.map((kind) => {
                        const Icon = KIND_STYLE[kind].icon;
                        return (
                          <Hint key={kind} label={ASSET_KINDS[kind]}>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={draft.kind === kind}
                              aria-label={ASSET_KINDS[kind]}
                              style={tintOf({ kind })}
                              onClick={() => setDraft({ ...draft, kind })}
                              className={`grid h-8 w-7.5 place-items-center rounded-lg text-(--tint) transition ${draft.kind === kind ? "bg-tint" : "opacity-50 hover:bg-tint hover:opacity-100"}`}
                            >
                              <Icon size={17} />
                            </button>
                          </Hint>
                        );
                      })}
                    </span>
                    <input
                      autoFocus
                      aria-label="Nazwa składnika"
                      placeholder="Nazwa"
                      maxLength={500}
                      value={draft.name}
                      onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter") return;
                        event.preventDefault();
                        void addAsset();
                      }}
                      className="h-9 min-w-0 rounded-lg py-0"
                    />
                    <CurrencyInput
                      ariaLabel="Waluta składnika"
                      value={draft.currency}
                      onChange={(currency) => setDraft({ ...draft, currency })}
                    />
                    <button
                      type="button"
                      className="btn-primary h-9"
                      disabled={!draft.name.trim() || adding.busy}
                      onClick={() => void addAsset()}
                    >
                      Dodaj
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDraft(NEW_ASSET)}
                    className="mt-2 flex h-12 shrink-0 items-center gap-2.5 rounded-xl border-[1.5px] border-dashed border-muted/30 px-4.5 font-medium text-muted transition hover:border-accent hover:bg-accent-soft hover:text-accent"
                  >
                    <Plus size={18} />
                    Nowy składnik
                  </button>
                )}
                {currencies.length > 0 && (
                  <div className="mt-2 flex shrink-0 flex-col gap-0.5 border-t border-line/60 pt-2">
                    {currencies.map((currency) => {
                      const source = official(currency);
                      const invalid = rates[currency] !== undefined && !rateValid(currency);
                      return (
                        <div
                          key={currency}
                          className="grid h-13.5 grid-cols-[2.25rem_minmax(0,1fr)_11rem_2.25rem] items-center gap-2.5 px-2 sm:grid-cols-[2.25rem_minmax(0,1fr)_11rem_7rem_2.25rem]"
                        >
                          <Coins size={19} className="justify-self-center text-muted" />
                          <span className="min-w-0 leading-tight">
                            <span className="block truncate font-medium">Kurs {currency}</span>
                            <span className="block truncate text-xs text-muted">
                              {currencyNames.of(currency)}
                              {source && ` · NBP z ${dayLabel(source.day)}`}
                            </span>
                          </span>
                          <label
                            className={`flex h-9.5 items-center gap-1.5 rounded-lg border bg-surface px-3 transition focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20 ${invalid ? "border-danger" : "border-line"}`}
                          >
                            <input
                              ref={(element) => {
                                if (element) rateInputs.current.set(currency, element);
                                else rateInputs.current.delete(currency);
                              }}
                              inputMode="decimal"
                              aria-label={`Kurs ${currency}`}
                              placeholder="—"
                              value={rateText(currency)}
                              onChange={(event) => {
                                const text = event.target.value;
                                setRates((current) => ({ ...current, [currency]: text }));
                              }}
                              onFocus={(event) => event.target.select()}
                              onKeyDown={(event) => advance(event)}
                              className="min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-right font-medium tabular-nums placeholder:text-muted/70"
                            />
                            <span className="text-[13px] text-muted">zł</span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <Notice error={action.error || adding.error} />
              <footer className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-3.5">
                <span className="max-sm:hidden">
                  <Sparkline
                    values={earlier.map((item) => Number(item.total))}
                    draft={valid ? total : undefined}
                    color="var(--app-accent)"
                    width={150}
                    height={40}
                  />
                </span>
                <div className="mr-auto leading-tight tabular-nums">
                  <strong className="block text-[19px] font-semibold">{valid ? money(total, "PLN") : "—"}</strong>
                  {valid && base && (
                    <small className="text-[12.5px]">
                      <span className={change > 0.004 ? "text-success" : change < -0.004 ? "text-danger" : "text-muted"}>
                        {change > 0 ? "+" : ""}
                        {money(change, "PLN")}
                      </span>{" "}
                      <span className="text-muted">od {dayLabel(base.day)}</span>
                    </small>
                  )}
                </div>
                <Dialog.Close type="button" className="btn" disabled={busy}>
                  Anuluj
                </Dialog.Close>
                <button ref={saveButton} className="btn-primary" disabled={busy || !valid}>
                  <Check size={16} />
                  {action.busy ? "Zapisuję…" : "Zapisz"}
                </button>
              </footer>
            </form>
          </Tooltip.Provider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
