import * as Dialog from "@radix-ui/react-dialog";
import { useState, type CSSProperties, type FormEvent } from "react";
import { Check, Plus, X } from "lucide-react";
import CategoryIcon, { curatedIcons, iconName } from "./CategoryIcon";
import { Notice } from "./Forms";
import { nodeColor, swatches } from "../categoryPresentation";
import type { Category } from "../domain";
import { request } from "../hooks";

export type EditorTarget =
  | { category: Category }
  | { parent: Category | null; label: string };

export default function CategoryEditor({
  target,
  categories,
  onClose,
  onSaved,
}: {
  target: EditorTarget;
  categories: Category[];
  onClose: () => void;
  onSaved: (category: Category, created: boolean) => void;
}) {
  const editing = "category" in target ? target.category : null;
  const parent = "parent" in target ? target.parent : null;
  const base = editing ?? parent;
  const [label, setLabel] = useState(editing?.label ?? ("label" in target ? target.label : ""));
  const [color, setColor] = useState(base ? nodeColor(base.key, base.color) : swatches[11]);
  const [icon, setIcon] = useState(base ? iconName(base.key, base.icon) : "Tag");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const byKey = new Map(categories.map((category) => [category.key, category]));
  const ancestors = (category: Category | null): string[] => {
    const owner = category?.parent_key ? byKey.get(category.parent_key) : undefined;
    return owner ? [...ancestors(owner), owner.label] : [];
  };
  const place = editing
    ? ancestors(editing).join(" › ") || "Kategoria główna"
    : parent
      ? [...ancestors(parent), parent.label].join(" › ")
      : "Kategoria główna";
  const ownColors = categories
    .map((category) => category.color)
    .filter((value): value is string => !!value && !swatches.includes(value));
  const colors = [...new Set([...swatches, ...ownColors, color])];

  async function save(event: FormEvent) {
    event.preventDefault();
    const name = label.trim();
    if (!name) return;
    setBusy(true);
    setError("");
    try {
      const saved = editing
        ? await request<Category>(`/categories/${editing.key}`, "PUT", { label: name, icon, color })
        : await request<Category>("/categories", "POST", {
            label: name,
            icon,
            color,
            parent_key: parent?.key ?? null,
          });
      onSaved(saved, !editing);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Nie udało się zapisać kategorii.");
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && !busy && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-70 bg-slate-950/20 data-[state=open]:animate-in data-[state=open]:fade-in motion-reduce:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-70 flex max-h-[calc(100dvh-2rem)] w-[min(37.5rem,calc(100vw-2rem))] -translate-1/2 flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 motion-reduce:animate-none"
        >
          <form onSubmit={save} className="flex min-h-0 flex-col">
            <header className="flex items-center justify-between gap-4 border-b border-line px-5.5 py-4">
              <Dialog.Title className="text-[17px] font-semibold">
                {editing ? "Edytuj kategorię" : parent ? "Nowa podkategoria" : "Nowa kategoria"}
              </Dialog.Title>
              <Dialog.Close
                type="button"
                aria-label="Zamknij"
                className="grid size-8.5 place-items-center rounded-lg text-muted hover:bg-accent-soft"
              >
                <X size={18} />
              </Dialog.Close>
            </header>
            <div className="flex min-h-0 flex-col gap-4.5 overflow-y-auto px-5.5 py-5">
              <div
                style={{ "--tint": color } as CSSProperties}
                className="flex items-center gap-3.5 rounded-2xl bg-tint px-4 py-3 transition-colors"
              >
                <CategoryIcon categoryKey={editing?.key} customIcon={icon} customColor={color} size={28} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{label.trim() || "Nazwa kategorii"}</p>
                  <p className="truncate text-xs text-muted">{place}</p>
                </div>
              </div>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
                Nazwa
                <input
                  autoFocus
                  required
                  maxLength={80}
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="np. Siłownia"
                />
              </label>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-xs font-medium text-muted">Kolor</legend>
                <div className="grid grid-cols-10 gap-2.5">
                  {colors.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      aria-label={`Kolor ${swatch}`}
                      aria-pressed={swatch === color}
                      onClick={() => setColor(swatch)}
                      className="grid aspect-square place-items-center rounded-full text-white transition hover:scale-110"
                      style={{
                        backgroundColor: swatch,
                        boxShadow:
                          swatch === color ? `0 0 0 2px var(--app-surface), 0 0 0 4px ${swatch}` : undefined,
                      }}
                    >
                      {swatch === color && <Check size={14} strokeWidth={3} />}
                    </button>
                  ))}
                  <label
                    title="Własny kolor"
                    className="relative grid aspect-square cursor-pointer place-items-center rounded-full bg-[conic-gradient(#e15b64,#ec8b3a,#d1b246,#58a86b,#2aa3a0,#4b9fd6,#9566d6,#de68ab,#e15b64)] text-white transition hover:scale-110"
                  >
                    <Plus size={14} strokeWidth={3} className="drop-shadow" />
                    <input
                      type="color"
                      aria-label="Własny kolor"
                      value={color}
                      onChange={(event) => setColor(event.target.value)}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-xs font-medium text-muted">Ikona</legend>
                <div className="grid grid-cols-10 gap-1">
                  {Object.entries(curatedIcons).map(([name, Icon]) => (
                    <button
                      key={name}
                      type="button"
                      aria-label={name}
                      aria-pressed={name === icon}
                      onClick={() => setIcon(name)}
                      style={{ "--tint": color, color: name === icon ? color : undefined } as CSSProperties}
                      className={`grid aspect-square place-items-center rounded-lg transition ${
                        name === icon ? "bg-tint" : "text-muted hover:bg-surface-muted hover:text-ink"
                      }`}
                    >
                      <Icon size={18} />
                    </button>
                  ))}
                </div>
              </fieldset>
              <Notice error={error} />
            </div>
            <footer className="flex justify-end gap-2 border-t border-line px-5.5 py-3.5">
              <Dialog.Close type="button" className="btn-quiet" disabled={busy}>
                Anuluj
              </Dialog.Close>
              <button type="submit" className="btn-primary" disabled={!label.trim() || busy}>
                {busy ? "Zapisuję…" : "Zapisz"}
              </button>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
