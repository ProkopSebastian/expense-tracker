import { useState, type FormEvent } from "react";
import {
  Banknote,
  CreditCard,
  Gem,
  Landmark,
  PiggyBank,
  ScrollText,
  Shapes,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { Asset, AssetKind, Snapshot } from "../domain";
import { request, useAction } from "../hooks";
import { CurrencyInput, Modal, Notice } from "./Forms";
import AppSelect from "./AppSelect";

export const ASSET_KINDS: Record<AssetKind, string> = {
  account: "Konto",
  savings: "Oszczędności",
  bonds: "Obligacje",
  investments: "Inwestycje",
  cash: "Gotówka",
  gold: "Złoto",
  debt: "Długi",
  other: "Inne",
};
export const KIND_ORDER = Object.keys(ASSET_KINDS) as AssetKind[];
export const KIND_STYLE: Record<AssetKind, { icon: LucideIcon; color: string }> = {
  account: { icon: Landmark, color: "#4b9fd6" },
  savings: { icon: PiggyBank, color: "#58a86b" },
  bonds: { icon: ScrollText, color: "#9566d6" },
  investments: { icon: TrendingUp, color: "#2aa3a0" },
  cash: { icon: Banknote, color: "#9caa63" },
  gold: { icon: Gem, color: "#df9d51" },
  debt: { icon: CreditCard, color: "#e15b64" },
  other: { icon: Shapes, color: "#8f8379" },
};

export function byKindThenName(left: Asset, right: Asset) {
  return (
    KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind) ||
    left.name.localeCompare(right.name, "pl")
  );
}

export function byKindThenValue(left: Asset, right: Asset) {
  return (
    KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind) ||
    Number(right.latest?.pln ?? 0) - Number(left.latest?.pln ?? 0)
  );
}

export function zeroLast(assets: Asset[], snapshot?: Snapshot) {
  const isZero = (asset: Asset) =>
    Number(snapshot?.balances.find((item) => item.asset_id === asset.id)?.amount ?? NaN) === 0;
  return [...assets].sort((left, right) => Number(isZero(left)) - Number(isZero(right)) || byKindThenName(left, right));
}

const FORM_CLASS =
  "flex flex-col gap-5 p-5 sm:p-6 [&>p]:text-sm [&>p]:leading-relaxed [&_label]:flex [&_label]:flex-col [&_label]:gap-2 [&_label]:text-sm [&_label_small]:text-xs [&_label_small]:text-muted";

// Typed by hand in Polish, so "1 234,56" must read the same as "1234.56".
export function normalize(text = "") {
  return text.replace(/[\s ]/g, "").replace(",", ".");
}

export function isNumber(text = "") {
  return /^-?\d+(\.\d+)?$/.test(normalize(text));
}

export function AssetForm({
  asset,
  onClose,
  onSaved,
}: {
  asset?: Asset;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState<string>(asset?.kind ?? "account");
  const action = useAction(onSaved);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const entry = {
      name: fields.get("name"),
      kind,
      institution: fields.get("institution") || null,
    };
    const ok = await action.run(() =>
      asset
        ? request(`/wealth/assets/${asset.id}`, "PUT", {
            ...entry,
            is_active: fields.get("is_active") === "on",
          })
        : request("/wealth/assets", "POST", {
            ...entry,
            currency: fields.get("currency"),
          }),
    );
    if (ok) onClose();
  }
  async function remove() {
    if (
      await action.run(() => request(`/wealth/assets/${asset!.id}`, "DELETE"))
    )
      onClose();
  }
  return (
    <Modal
      title={asset ? "Składnik majątku" : "Nowy składnik majątku"}
      onClose={onClose}
      busy={action.busy}
    >
      <form onSubmit={submit} className={FORM_CLASS}>
        <Notice error={action.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            Nazwa
            <input
              name="name"
              required
              maxLength={500}
              defaultValue={asset?.name}
            />
            <small>Na przykład Obligacje skarbowe albo Revolut EUR.</small>
          </label>
          <label>
            Rodzaj
            <AppSelect
              ariaLabel="Rodzaj składnika"
              value={kind}
              onValueChange={setKind}
              options={KIND_ORDER.map((key) => ({
                value: key,
                label: ASSET_KINDS[key],
              }))}
            />
          </label>
          <label>
            Waluta
            {asset ? (
              <input value={asset.currency} disabled />
            ) : (
              <CurrencyInput
                name="currency"
                ariaLabel="Waluta składnika"
                defaultValue="PLN"
              />
            )}
            <small>
              {asset
                ? "Waluty nie można zmienić."
                : "W tej walucie będziesz wpisywać kwotę."}
            </small>
          </label>
          <label className="sm:col-span-2">
            Gdzie (opcjonalnie)
            <input
              name="institution"
              maxLength={500}
              defaultValue={asset?.institution ?? ""}
              placeholder="Bank, broker, skarbonka…"
            />
          </label>
          {asset && (
            <label className="flex-row! items-center sm:col-span-2">
              <input
                type="checkbox"
                name="is_active"
                defaultChecked={asset.is_active}
              />
              Aktywny — pokazuj przy aktualizacji stanu
            </label>
          )}
        </div>
        {asset && (
          <p className="text-muted">
            Nieaktywny składnik zachowuje całą historię, tylko nie pojawia się
            przy kolejnych aktualizacjach. Przed dezaktywacją zapisz jego zerową
            wartość i uwzględnij ewentualne przeniesienie środków.
          </p>
        )}
        <footer className="flex flex-wrap justify-end gap-2 border-t border-line pt-5">
          {asset && !asset.latest && (
            <button
              type="button"
              className="btn-danger mr-auto"
              disabled={action.busy}
              onClick={remove}
            >
              Usuń
            </button>
          )}
          <button
            type="button"
            className="btn"
            disabled={action.busy}
            onClick={onClose}
          >
            Anuluj
          </button>
          <button className="btn-primary" disabled={action.busy}>
            {action.busy ? "Zapisuję…" : asset ? "Zapisz" : "Dodaj składnik"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
