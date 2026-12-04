import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import * as Toast from "@radix-ui/react-toast";
import { useRef, useState, type ReactNode } from "react";
import { X, CheckCircle2, AlertCircle, Search, ChevronDown, Check } from "lucide-react";
import type { Category } from "../domain";

export interface CategoryNode {
  category: Category;
  children: CategoryNode[];
}

const byLabel = (left: Category, right: Category) =>
  left.label.localeCompare(right.label, "pl");

export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  const byParent = new Map<string, Category[]>();
  const knownKeys = new Set(categories.map((category) => category.key));
  const roots: Category[] = [];

  for (const category of categories) {
    if (category.parent_key && knownKeys.has(category.parent_key)) {
      const children = byParent.get(category.parent_key) ?? [];
      children.push(category);
      byParent.set(category.parent_key, children);
    } else {
      roots.push(category);
    }
  }

  const build = (category: Category): CategoryNode => ({
    category,
    children: (byParent.get(category.key) ?? []).sort(byLabel).map(build),
  });
  return roots.sort(byLabel).map(build);
}

function normalizePolish(text: string) {
  return text.toLocaleLowerCase("pl");
}

// ISO 4217 codes ship with the platform; keeping a hand-written list here would only go stale.
const CURRENCY_CODES = Intl.supportedValuesOf("currency");

const CURRENCY_NAMES = new Intl.DisplayNames("pl", { type: "currency" });

export function CurrencyInput({
  name,
  ariaLabel,
  value,
  defaultValue,
  onChange,
}: {
  name?: string;
  ariaLabel: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  const [own, setOwn] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const current = value ?? own;
  const needle = normalizePolish(search);
  const matches = CURRENCY_CODES.filter(
    (code) => normalizePolish(code).includes(needle) || normalizePolish(CURRENCY_NAMES.of(code) ?? "").includes(needle),
  );
  function pick(code: string) {
    setOwn(code);
    onChange?.(code);
    setOpen(false);
  }
  return (
    <Popover.Root
      // Modal gives the list its own scroll lock, so it scrolls even when opened from a dialog.
      modal
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSearch("");
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className="flex min-h-10 min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-left text-sm text-ink transition hover:border-accent/40 data-[state=open]:border-accent"
        >
          <span className={`min-w-0 flex-1 truncate ${current ? "" : "text-muted"}`}>{current || "Wybierz"}</span>
          <ChevronDown size={16} className="shrink-0 text-muted" />
        </button>
      </Popover.Trigger>
      {name && <input type="hidden" name={name} value={current} />}
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          collisionPadding={8}
          className="z-60 flex max-h-(--radix-popover-content-available-height) w-[min(18rem,90vw)] flex-col overflow-hidden rounded-xl border border-line bg-surface text-ink shadow-xl"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchInputRef.current?.focus();
          }}
        >
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <Search size={15} className="shrink-0 text-muted" />
            <input
              ref={searchInputRef}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                if (matches[0]) pick(matches[0]);
              }}
              placeholder="Szukaj waluty…"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            />
          </div>
          <div className="max-h-64 overflow-y-auto p-1">
            {matches.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => pick(code)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-accent-soft ${code === current ? "font-semibold text-accent" : ""}`}
              >
                <span className="w-10 shrink-0">{code}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-muted">{CURRENCY_NAMES.of(code)}</span>
                {code === current && <Check size={15} className="shrink-0" />}
              </button>
            ))}
            {!matches.length && <p className="px-3 py-2 text-sm text-muted">Brak takiej waluty.</p>}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
export function Notice({
  error,
  notice,
  undoLabel,
  onUndo,
  onDismiss,
  extra,
}: {
  error?: string;
  notice?: string;
  extra?: { label: string; onClick: () => void };
  undoLabel?: string | null;
  onUndo?: () => void;
  onDismiss?: () => void;
}) {
  return (
    <>
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-3 rounded-xl px-4 py-3 text-sm leading-relaxed [&_svg]:shrink-0 bg-danger/10 text-danger"
        >
          <AlertCircle size={17} />
          {error}
        </div>
      )}
      {notice && (
        <SuccessToast
          key={notice}
          notice={notice}
          undoLabel={onUndo ? undoLabel : null}
          onUndo={onUndo}
          onDismiss={onDismiss}
          extra={extra}
        />
      )}
    </>
  );
}
function SuccessToast({
  notice,
  undoLabel,
  onUndo,
  onDismiss,
  extra,
}: {
  notice: string;
  extra?: { label: string; onClick: () => void };
  undoLabel?: string | null;
  onUndo?: () => void;
  onDismiss?: () => void;
}) {
  const [open, setOpen] = useState(true),
    [paused, setPaused] = useState(false);
  const hasAction = Boolean(extra || undoLabel);
  // A notice with a button stays twice as long, because Undo is not offered anywhere else.
  const duration = hasAction ? 10_000 : 5_000;
  return (
    <Toast.Root
      open={open}
      onOpenChange={(next) => {
        if (next) return;
        // Radix keeps the viewport paused when its last toast closes under the pointer, so the
        // next toast would never count down; its own window-focus resume clears that state.
        window.dispatchEvent(new FocusEvent("focus"));
        setOpen(false);
        onDismiss?.();
      }}
      duration={duration}
      onPause={() => setPaused(true)}
      onResume={() => setPaused(false)}
      className="rounded-xl bg-surface shadow-xl data-[state=open]:animate-in data-[state=open]:fade-in motion-reduce:animate-none"
    >
      <div className="flex items-center gap-3 rounded-xl border border-success/25 bg-success/10 py-2.5 pr-2.5 pl-4 text-sm leading-relaxed text-success [&_svg]:shrink-0">
        <CheckCircle2 size={17} />
        <Toast.Description className="whitespace-pre-line">{notice}</Toast.Description>
        {extra && (
          <Toast.Action
            altText={extra.label}
            className="ml-auto rounded-md bg-success/15 px-2 py-1 font-medium hover:bg-success/25"
            onClick={extra.onClick}
          >
            {extra.label}
          </Toast.Action>
        )}
        {onUndo && undoLabel && (
          <Toast.Action
            altText="Cofnij ostatnią zmianę"
            className={`${extra ? "" : "ml-auto "}rounded-md px-2 py-1 font-medium underline-offset-2 hover:underline`}
            onClick={onUndo}
          >
            Cofnij: {undoLabel.charAt(0).toLocaleLowerCase("pl") + undoLabel.slice(1)}
          </Toast.Action>
        )}
        <Toast.Close
          aria-label="Zamknij komunikat"
          className={`${hasAction ? "" : "ml-auto "}relative grid size-8 shrink-0 place-items-center rounded-full hover:bg-success/15`}
        >
          <svg viewBox="0 0 32 32" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="16" cy="16" r="14.5" fill="none" strokeWidth="2" className="stroke-current opacity-20" />
            {/* Keyed by duration: Radix restarts its timer when the duration changes, and so must the ring. */}
            <circle
              key={duration}
              cx="16"
              cy="16"
              r="14.5"
              fill="none"
              strokeWidth="2"
              pathLength={1}
              strokeDasharray="1"
              className={`animate-toast-countdown stroke-current motion-reduce:hidden ${paused ? "[animation-play-state:paused]" : ""}`}
              style={{ animationDuration: `${duration}ms` }}
            />
          </svg>
          <X size={15} />
        </Toast.Close>
      </div>
    </Toast.Root>
  );
}
export function Modal({
  title,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const returnFocus = useRef(document.activeElement as HTMLElement | null);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in motion-reduce:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => {
            if (busy) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (busy) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus.current?.focus();
          }}
          className="fixed left-1/2 top-[6vh] z-50 max-h-[88dvh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-y-auto rounded-2xl border border-line bg-surface text-ink shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 motion-reduce:animate-none"
        >
          <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
            <Dialog.Title className="text-lg font-semibold">
              {title}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-lg text-muted hover:bg-accent-soft"
                aria-label="Zamknij"
                disabled={busy}
              >
                <X size={20} />
              </button>
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
