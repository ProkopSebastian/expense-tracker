import { Fragment, useState, type CSSProperties } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import * as Tooltip from "@radix-ui/react-tooltip";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import type { Asset, Snapshot, WealthData } from "../domain";
import { request, useAction, useResource, useSessionState } from "../hooks";
import { dayLabel, money, rateFormat } from "../api";
import { Modal, Notice } from "../components/Forms";
import HelpPopover from "../components/HelpPopover";
import Hint from "../components/Hint";
import Sparkline from "../components/Sparkline";
import WealthChart from "../components/WealthChart";
import WealthUpdate, { type UpdateTarget } from "../components/WealthUpdate";
import { displayedBalance } from "../wealthFormState";
import {
  ASSET_KINDS,
  AssetForm,
  KIND_ORDER,
  KIND_STYLE,
  byKindThenName,
  byKindThenValue,
  zeroLast,
} from "../components/WealthForms";

const MISSING = "—";
const TILE_GRID = "grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(14.5rem,1fr))] sm:gap-3";

function signedMoney(value: number) {
  return `${value > 0 ? "+" : ""}${money(value, "PLN")}`;
}

function trendClass(value: number) {
  return value > 0.004 ? "text-success" : value < -0.004 ? "text-danger" : "text-muted";
}

function AssetTile({
  asset,
  snapshots,
  onOpen,
  onEdit,
}: {
  asset: Asset;
  snapshots: Snapshot[];
  onOpen: () => void;
  onEdit: () => void;
}) {
  const { icon: Icon, color } = KIND_STYLE[asset.kind];
  const lastDay = snapshots.at(-1)?.day;
  const latest = displayedBalance(asset, lastDay);
  const previous = snapshots.at(-2)?.balances.find((balance) => balance.asset_id === asset.id);
  const change = latest && previous ? Number(latest.pln) - Number(previous.pln) : null;
  const history = snapshots.map((snapshot) => {
    const balance = snapshot.balances.find((item) => item.asset_id === asset.id);
    return balance ? Number(balance.pln) : null;
  });
  const details = [
    asset.institution,
    latest?.rate && money(latest.amount, asset.currency),
    latest && latest.day !== lastDay && `z ${dayLabel(latest.day)}`,
  ].filter(Boolean);
  return (
    <li
      style={{ "--tint": color } as CSSProperties}
      className="group card relative flex h-33.5 flex-col gap-2.5 px-4 pt-3.5 pb-3 transition-colors hover:bg-[color-mix(in_srgb,var(--tint)_8%,var(--app-surface))]"
    >
      <button
        type="button"
        onClick={onOpen}
        className="grid grid-cols-[1.375rem_minmax(0,1fr)] items-center gap-x-2.5 text-left after:absolute after:inset-0 after:rounded-[inherit]"
      >
        <Icon size={19} className="text-(--tint)" />
        <span className="truncate pr-6 font-medium">{asset.name}</span>
        <span className="col-start-2 truncate text-xs text-muted">
          {details.join(" · ") || ASSET_KINDS[asset.kind]}
        </span>
      </button>
      <strong className="mt-auto text-lg leading-tight font-semibold tracking-tight tabular-nums sm:text-[21px]">
        {latest ? money(latest.pln, "PLN") : MISSING}
      </strong>
      <span className="flex min-h-6 items-end justify-between gap-2 text-[12.5px] tabular-nums">
        <span className={trendClass(change ?? 0)}>
          {change === null ? "" : Math.abs(change) < 0.005 ? "bez zmian" : signedMoney(change)}
        </span>
        <span className="max-sm:hidden">
          <Sparkline values={history} color={color} />
        </span>
      </span>
      <Hint label="Edytuj składnik">
        <button
          type="button"
          aria-label={`Edytuj: ${asset.name}`}
          onClick={onEdit}
          className="absolute top-2.5 right-2.5 z-10 grid size-7.5 place-items-center rounded-lg text-muted opacity-0 transition group-hover:opacity-100 hover:bg-surface hover:text-ink focus-visible:opacity-100"
        >
          <Pencil size={15} />
        </button>
      </Hint>
    </li>
  );
}

function TileGroup({
  title,
  assets,
  snapshots,
  onOpen,
  onEdit,
}: {
  title: string;
  assets: Asset[];
  snapshots: Snapshot[];
  onOpen: (asset: Asset) => void;
  onEdit: (asset: Asset) => void;
}) {
  if (!assets.length) return null;
  return (
    <details className="group mt-4">
      <summary className="flex w-fit items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronRight size={16} className="transition group-open:rotate-90" />
        {title} ({assets.length})
      </summary>
      <ul className={`mt-2 ${TILE_GRID}`}>
        {assets.map((asset) => (
          <AssetTile
            key={asset.id}
            asset={asset}
            snapshots={snapshots}
            onOpen={() => onOpen(asset)}
            onEdit={() => onEdit(asset)}
          />
        ))}
      </ul>
    </details>
  );
}

function Allocation({ snapshot }: { snapshot: Snapshot }) {
  const kinds = KIND_ORDER.filter((kind) => Number(snapshot.by_kind[kind] ?? 0) !== 0);
  const value = (kind: (typeof kinds)[number]) => Number(snapshot.by_kind[kind]);
  const positive = kinds.reduce((sum, kind) => sum + Math.max(value(kind), 0), 0);
  return (
    <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-l lg:border-line/70 lg:pl-6">
      <div className="mt-1.5 mb-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {kinds
          .filter((kind) => value(kind) > 0)
          .map((kind) => (
            <Hint key={kind} label={ASSET_KINDS[kind]}>
              <i
                className="block h-full"
                style={{ width: `${(value(kind) / positive) * 100}%`, background: KIND_STYLE[kind].color }}
              />
            </Hint>
          ))}
      </div>
      <ul>
        {kinds.map((kind) => {
          const Icon = KIND_STYLE[kind].icon;
          return (
            <li
              key={kind}
              className="grid h-7.5 grid-cols-[1.375rem_minmax(0,1fr)_2.25rem_auto] items-center gap-2 px-1.5 text-[13px]"
            >
              <Icon size={15} style={{ color: KIND_STYLE[kind].color }} />
              <span className="truncate">{ASSET_KINDS[kind]}</span>
              <span className="text-right text-xs text-muted tabular-nums">
                {value(kind) > 0 ? `${Math.round((value(kind) / positive) * 100)}%` : ""}
              </span>
              <span className="text-right tabular-nums">{money(value(kind), "PLN")}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Overview({
  data,
  onUpdate,
  onEdit,
}: {
  data: WealthData;
  onUpdate: (target: UpdateTarget) => void;
  onEdit: (asset: Asset) => void;
}) {
  const last = data.snapshots.at(-1);
  const change = Number(last?.change ?? 0);
  const active = data.assets.filter((asset) => asset.is_active);
  // An emptied account or one left out of the latest snapshot would only clutter the tiles.
  const zero = active.filter((asset) => {
    const balance = displayedBalance(asset, last?.day);
    return balance === null ? Boolean(last) : Number(balance.amount) === 0;
  });
  const current = active.filter((asset) => !zero.includes(asset)).sort(byKindThenValue);
  const inactive = data.assets.filter((asset) => !asset.is_active).sort(byKindThenName);
  return (
    <>
      <section className="card grid gap-x-7 gap-y-2 p-6 lg:grid-cols-[minmax(0,1fr)_18.75rem]">
        {last ? (
          <>
            <div>
              <h2 className="text-sm font-normal tracking-normal text-muted">Stan na {dayLabel(last.day)}</h2>
              <strong className="mt-1 block text-4xl font-semibold tracking-tight tabular-nums">
                {money(last.total, "PLN")}
              </strong>
              {last.change !== null && data.snapshots.length > 1 && (
                <p className="mt-1 text-sm tabular-nums">
                  <span className={trendClass(change)}>{signedMoney(change)}</span>{" "}
                  <span className="text-muted">od {dayLabel(data.snapshots.at(-2)!.day)}</span>
                </p>
              )}
            </div>
            <div className="min-w-0 lg:col-start-1">
              <WealthChart snapshots={data.snapshots} onPick={(snapshot) => onUpdate({ snapshot })} />
            </div>
            <Allocation snapshot={last} />
          </>
        ) : (
          <p className="flex min-h-32 items-center justify-center text-center text-sm text-muted lg:col-span-2">
            Kliknij „Aktualizuj stan” i wpisz, ile masz na każdym składniku.
          </p>
        )}
      </section>
      <ul className={`mt-4.5 ${TILE_GRID}`}>
        {current.map((asset) => (
          <AssetTile
            key={asset.id}
            asset={asset}
            snapshots={data.snapshots}
            onOpen={() => onUpdate({ focus: asset.id })}
            onEdit={() => onEdit(asset)}
          />
        ))}
        <li>
          <button
            type="button"
            onClick={() => onUpdate({ adding: true })}
            className="flex h-33.5 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-muted/35 font-medium text-muted transition hover:border-accent hover:bg-accent-soft hover:text-accent"
          >
            <Plus size={18} />
            Nowy składnik
          </button>
        </li>
      </ul>
      <TileGroup
        title="Zerowe i puste"
        assets={zero}
        snapshots={data.snapshots}
        onOpen={(asset) => onUpdate({ focus: asset.id })}
        onEdit={onEdit}
      />
      <TileGroup
        title="Nieaktywne"
        assets={inactive}
        snapshots={data.snapshots}
        onOpen={onEdit}
        onEdit={onEdit}
      />
    </>
  );
}

function SnapshotDetails({
  snapshot,
  assets,
  onEdit,
  onRemove,
}: {
  snapshot: Snapshot;
  assets: Asset[];
  onEdit: (snapshot: Snapshot) => void;
  onRemove: (snapshot: Snapshot) => void;
}) {
  const rates = Object.entries(snapshot.rates)
    .map(([currency, rate]) => `${currency} ${rateFormat.format(Number(rate))}`)
    .join(" · ");
  return (
    <>
      <ul className="grid gap-x-8 gap-y-1.5 py-2 sm:grid-cols-2">
        {zeroLast(assets, snapshot).map((asset) => {
          const balance = snapshot.balances.find(
            (item) => item.asset_id === asset.id,
          );
          return (
            <li key={asset.id} className="flex justify-between gap-4">
              <span className="truncate text-muted">{asset.name}</span>
              <span className="tabular-nums">
                {!balance
                  ? MISSING
                  : asset.currency === "PLN"
                    ? money(balance.pln, "PLN")
                    : `${money(balance.amount, asset.currency)} = ${money(balance.pln, "PLN")}`}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/60 py-3">
        <span className="text-muted">
          {rates ? `Kursy z tego dnia: ${rates}` : "Wszystko w złotówkach."}
        </span>
        <span className="flex gap-2">
          <button className="btn" onClick={() => onEdit(snapshot)}>
            <Pencil size={15} />
            Popraw
          </button>
          <button className="btn-danger" onClick={() => onRemove(snapshot)}>
            <Trash2 size={15} />
            Usuń
          </button>
        </span>
      </div>
    </>
  );
}

function History({
  data,
  onEdit,
  onRemove,
}: {
  data: WealthData;
  onEdit: (snapshot: Snapshot) => void;
  onRemove: (snapshot: Snapshot) => void;
}) {
  const [openId, setOpenId] = useState<number | null>(null);
  const kinds = KIND_ORDER.filter((kind) =>
    data.assets.some((asset) => asset.kind === kind),
  );
  if (!data.snapshots.length) {
    return (
      <p className="card flex min-h-32 items-center justify-center p-6 text-center text-sm text-muted">
        Historia pojawi się po pierwszej aktualizacji wartości.
      </p>
    );
  }
  return (
    <section className="card overflow-x-auto p-6">
      <table className="w-full text-sm [&_td]:border-t [&_td]:border-line/40 [&_td]:py-2.5 [&_td]:pr-4 [&_td]:whitespace-nowrap [&_th]:pr-4 [&_th]:pb-2 [&_th]:text-xs [&_th]:font-normal [&_th]:whitespace-nowrap [&_th]:text-muted">
        <thead>
          <tr>
            <th className="text-left">Data</th>
            {kinds.map((kind) => (
              <th key={kind} className="text-right">
                {ASSET_KINDS[kind]}
              </th>
            ))}
            <th className="text-right">Razem</th>
          </tr>
        </thead>
        <tbody>
          {[...data.snapshots].reverse().map((snapshot) => {
            const open = openId === snapshot.id;
            return (
              <Fragment key={snapshot.id}>
                <tr
                  className="cursor-pointer transition hover:bg-accent-soft/50"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : snapshot.id)}
                >
                  <td className="tabular-nums">
                    <span className="flex items-center gap-2">
                      <ChevronRight
                        size={15}
                        className={`text-muted transition ${open ? "rotate-90" : ""}`}
                      />
                      {dayLabel(snapshot.day)}
                    </span>
                  </td>
                  {kinds.map((kind) => (
                    <td key={kind} className="text-right tabular-nums">
                      {snapshot.by_kind[kind]
                        ? money(snapshot.by_kind[kind], "PLN")
                        : MISSING}
                    </td>
                  ))}
                  <td className="text-right font-semibold tabular-nums">
                    {money(snapshot.total, "PLN")}
                  </td>
                </tr>
                {open && (
                  <tr>
                    <td
                      colSpan={kinds.length + 2}
                      className="bg-surface-muted/40 px-4"
                    >
                      <SnapshotDetails
                        snapshot={snapshot}
                        assets={data.assets}
                        onEdit={onEdit}
                        onRemove={onRemove}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default function WealthPage({
  revision,
  onChanged,
}: {
  revision: number;
  onChanged: () => void;
}) {
  const { data, error, loading } = useResource<WealthData>("/wealth", revision);
  const [view, setView] = useSessionState("wealth.view", "overview");
  const [update, setUpdate] = useState<UpdateTarget | null>(null);
  const [assetForm, setAssetForm] = useState<{ asset?: Asset } | null>(null);
  const [removing, setRemoving] = useState<Snapshot | null>(null);
  const action = useAction(() => {
    setRemoving(null);
    onChanged();
  });
  const hasActive = Boolean(data?.assets.some((asset) => asset.is_active));
  return (
    <Tooltip.Provider delayDuration={300}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1>Majątek</h1>
          <HelpPopover label="Jak działa majątek">
            <div className="flex flex-col gap-3">
              <p>
                Co jakiś czas wpisujesz, ile masz na każdym koncie, lokacie czy
                w obligacjach. Z tych zapisów powstaje wykres całego majątku.
              </p>
              <p>
                Nie dotyka to wydatków ani portfeli. Gdy obligacje zostaną
                wykupione na konto, przy następnej aktualizacji wpisujesz po
                prostu nowe kwoty obu składników.
              </p>
            </div>
          </HelpPopover>
        </div>
        <button
          className="btn-primary"
          disabled={!hasActive}
          onClick={() => setUpdate({})}
        >
          <Pencil size={16} />
          Aktualizuj stan
        </button>
      </div>
      <Notice
        error={error || action.error}
        notice={action.notice}
        undoLabel={action.undoLabel}
        onUndo={action.undo}
        onDismiss={action.dismiss}
      />
      {!data ? (
        !error && (
          <div className="card flex min-h-48 items-center justify-center text-sm text-muted">
            {loading && "Wczytuję…"}
          </div>
        )
      ) : !data.assets.length ? (
        <div className="card flex min-h-48 flex-col items-center justify-center gap-4 px-6 py-10 text-center text-sm text-muted">
          <h2 className="text-ink">Wszystkie oszczędności w jednym miejscu</h2>
          <p className="max-w-md leading-relaxed">
            Dodaj konta, lokaty, obligacje, gotówkę czy długi. Potem co jakiś
            czas wpisuj, ile na nich masz — zobaczysz, jak zmienia się Twój
            majątek.
          </p>
          <button className="btn-primary" onClick={() => setAssetForm({})}>
            <Plus size={17} />
            Dodaj pierwszy składnik
          </button>
        </div>
      ) : (
        <Tabs.Root value={view} onValueChange={setView}>
          <Tabs.List aria-label="Widok majątku" className="segmented mb-5">
            <Tabs.Trigger value="overview">Przegląd</Tabs.Trigger>
            <Tabs.Trigger value="history">Historia</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="overview">
            <Overview
              data={data}
              onUpdate={setUpdate}
              onEdit={(asset) => setAssetForm({ asset })}
            />
          </Tabs.Content>
          <Tabs.Content value="history">
            <History
              data={data}
              onEdit={(snapshot) => setUpdate({ snapshot })}
              onRemove={setRemoving}
            />
          </Tabs.Content>
        </Tabs.Root>
      )}
      {data && update && (
        <WealthUpdate
          assets={data.assets}
          snapshots={data.snapshots}
          target={update}
          onClose={() => setUpdate(null)}
          onChanged={onChanged}
        />
      )}
      {assetForm && (
        <AssetForm
          asset={assetForm.asset}
          onClose={() => setAssetForm(null)}
          onSaved={onChanged}
        />
      )}
      {removing && (
        <Modal
          title="Usunąć ten zapis?"
          onClose={() => setRemoving(null)}
          busy={action.busy}
        >
          <div className="flex flex-col gap-5 p-5 text-sm sm:p-6">
            <p>
              Stan na {dayLabel(removing.day)}: {money(removing.total, "PLN")}.
            </p>
            <p className="text-muted">
              Składniki zostają. Znikają tylko kwoty i kursy z tego dnia.
            </p>
            <Notice error={action.error} />
            <footer className="flex flex-wrap justify-end gap-2 border-t border-line pt-5">
              <button
                className="btn"
                onClick={() => setRemoving(null)}
                disabled={action.busy}
              >
                Anuluj
              </button>
              <button
                className="btn-danger"
                disabled={action.busy}
                onClick={() =>
                  action.run(
                    () => request(`/wealth/snapshots/${removing.id}`, "DELETE"),
                    "Zapis usunięty.",
                  )
                }
              >
                Usuń
              </button>
            </footer>
          </div>
        </Modal>
      )}
    </Tooltip.Provider>
  );
}
