import * as Dialog from "@radix-ui/react-dialog";
import * as Tooltip from "@radix-ui/react-tooltip";
import { useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, ChevronLeft, ChevronRight, GripVertical, Pencil, Plus, Search, X } from "lucide-react";
import CategoryIcon from "./CategoryIcon";
import CategoryEditor, { type EditorTarget } from "./CategoryEditor";
import { buildCategoryTree, Notice, type CategoryNode } from "./Forms";
import { nodeColor } from "../categoryPresentation";
import type { Category, Meta } from "../domain";
import { request, useResource } from "../hooks";

export interface CategorySubject {
  title: string;
  date?: string;
  amount?: string;
}

export interface CategorySuggestion {
  categoryKey: string;
  confidence: number | null;
  rationale: string | null;
}

const SECTIONS = [
  { name: "Wydatki", includes: (category: Category) => category.kind === "expense" },
  { name: "Przychody i przelewy", includes: (category: Category) => category.kind !== "expense" },
];

const RECENT_KEY = "category-select-recent";

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function pushRecent(key: string) {
  try {
    const next = [key, ...loadRecent().filter((existing) => existing !== key)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* Storage is optional. */
  }
}

const tintOf = (category: Category) =>
  ({ "--tint": nodeColor(category.key, category.color) }) as CSSProperties;

function descendants(node: CategoryNode, depth = 1): { category: Category; depth: number }[] {
  return node.children.flatMap((child) => [{ category: child.category, depth }, ...descendants(child, depth + 1)]);
}

const TOOLTIP_CLASS =
  "z-80 max-w-85 rounded-lg bg-ink px-2.5 py-1.5 text-[12.5px] leading-snug text-surface shadow-xl data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in motion-reduce:animate-none";

// Shows the whole text on hover only when the layout had to cut it.
function FullTextOnHover({ text, className }: { text: string; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const clipped = () => {
    const element = ref.current;
    return !!element && (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight);
  };
  return (
    <Tooltip.Root open={open} onOpenChange={(next) => setOpen(next && clipped())}>
      <Tooltip.Trigger asChild>
        <span ref={ref} className={className}>
          {text}
        </span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="top" sideOffset={6} className={TOOLTIP_CLASS}>
          {text}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function CategoryOption({
  category,
  subtitle,
  depth = 0,
  selected,
  onSelect,
}: {
  category: Category;
  subtitle?: string;
  depth?: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{ ...tintOf(category), paddingLeft: depth > 1 ? `${(depth - 1) * 1.5 + 0.5}rem` : undefined }}
      className={`flex min-h-10 w-full shrink-0 items-center gap-2.5 rounded-[10px] px-2 py-1 text-left text-sm hover:bg-tint ${selected ? "bg-tint" : ""}`}
    >
      <CategoryIcon categoryKey={category.key} customIcon={category.icon} customColor={category.color} />
      <span className="min-w-0 flex-1">
        <FullTextOnHover text={category.label} className={`block truncate ${selected ? "font-semibold" : ""}`} />
        {subtitle && <FullTextOnHover text={subtitle} className="block truncate text-[11.5px] text-muted" />}
      </span>
      {selected && <Check size={15} className="shrink-0 text-accent" />}
    </button>
  );
}

function RootTile({
  node,
  arranging,
  highlighted,
  picked,
  faded,
  onOpen,
}: {
  node: CategoryNode;
  arranging: boolean;
  highlighted: boolean;
  picked: boolean;
  faded: boolean;
  onOpen: () => void;
}) {
  const { category } = node;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: category.key,
    disabled: !arranging,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={arranging ? undefined : onOpen}
      {...(arranging ? { ...attributes, ...listeners } : {})}
      style={{ ...tintOf(category), transform: CSS.Translate.toString(transform), transition }}
      className={`relative flex flex-col items-center gap-1.5 rounded-xl border px-0.5 pt-2 pb-1.5 text-center text-xs leading-tight short:flex-row short:gap-2 short:py-1.5 short:pr-6 short:pl-2.5 short:text-left ${
        arranging
          ? "cursor-grab touch-none border-line bg-surface shadow-xs hover:border-accent/45 hover:shadow-md active:cursor-grabbing"
          : `border-transparent hover:bg-tint ${highlighted ? "bg-tint" : ""}`
      } ${isDragging ? "border-dashed border-accent opacity-35 shadow-none" : ""} ${faded ? "opacity-30" : ""}`}
    >
      {picked && (
        <span className="absolute top-2 left-2.5 grid size-4 place-items-center rounded-full bg-accent text-white short:top-0.5 short:left-0.5">
          <Check size={10} strokeWidth={3.5} />
        </span>
      )}
      <span className="grid h-10 place-items-center short:h-6 [&>svg]:size-6.5 short:[&>svg]:size-5">
        <CategoryIcon categoryKey={category.key} customIcon={category.icon} customColor={category.color} />
      </span>
      <FullTextOnHover
        text={category.label}
        className="line-clamp-2 text-balance wrap-normal short:min-w-0 short:flex-1"
      />
      {arranging ? (
        <GripVertical size={14} className="absolute top-1.5 right-1.5 text-muted" />
      ) : (
        node.children.length > 0 && (
          <ChevronRight
            size={13}
            className="absolute top-3 right-3 text-muted/70 short:top-1/2 short:right-2 short:-translate-y-1/2"
          />
        )
      )}
    </button>
  );
}

export function CategorySelect({
  categories,
  value,
  onChange,
  label = "Kategoria",
  inline = false,
  subject,
  suggestion,
}: {
  categories: Category[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  inline?: boolean;
  subject?: CategorySubject;
  suggestion?: CategorySuggestion;
}) {
  const queryClient = useQueryClient();
  const { data: meta } = useResource<Meta>("/meta");
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [arranging, setArranging] = useState(false);
  const [arranged, setArranged] = useState<string[] | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [error, setError] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const byKey = useMemo(() => new Map(categories.map((category) => [category.key, category])), [categories]);
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const order = arranged ?? meta?.category_order;
  const roots = useMemo(() => {
    const rank = new Map((order ?? []).map((key, index) => [key, index]));
    return [...tree].sort(
      (left, right) =>
        (rank.get(left.category.key) ?? Infinity) - (rank.get(right.category.key) ?? Infinity),
    );
  }, [tree, order]);

  const rootOf = (key: string) => {
    let category = byKey.get(key);
    while (category?.parent_key && byKey.has(category.parent_key)) category = byKey.get(category.parent_key);
    return category?.key ?? null;
  };
  const trail = (category: Category): string => {
    const parent = category.parent_key ? byKey.get(category.parent_key) : undefined;
    return parent ? [trail(parent), parent.label].filter(Boolean).join(" › ") : "";
  };

  const selected = value ? byKey.get(value) : undefined;
  const pickedRoot = value ? rootOf(value) : null;
  const proposal = suggestion ? byKey.get(suggestion.categoryKey) : undefined;
  const rationale = value && value === proposal?.key ? suggestion?.rationale : null;
  const query = term.trim().toLocaleLowerCase("pl");
  const matches = (category: Category) => category.label.toLocaleLowerCase("pl").includes(query);
  const hits = query
    ? categories.filter(matches).sort((left, right) => left.label.length - right.label.length).slice(0, 9)
    : [];
  const activeNode = active && !query && !arranging ? tree.find((node) => node.category.key === active) : undefined;
  const recent = loadRecent()
    .filter((key) => key !== proposal?.key)
    .map((key) => byKey.get(key))
    .filter((category): category is Category => !!category)
    .slice(0, 5);

  function reset(next: boolean) {
    setOpen(next);
    setTerm("");
    setArranging(false);
    setArranged(null);
    setError("");
    setActive(next && value ? rootOf(value) : null);
  }

  function choose(key: string) {
    onChange(key);
    if (key) pushRecent(key);
    setOpen(false);
  }

  async function saveOrder(keys: string[]) {
    const previous = arranged;
    setArranged(keys);
    setError("");
    try {
      await request("/category-order", "PUT", { keys });
      await queryClient.invalidateQueries({ queryKey: ["/meta"] });
    } catch (saveError) {
      setArranged(previous);
      setError(saveError instanceof Error ? saveError.message : "Nie udało się zapisać kolejności.");
    }
  }

  function moveTile({ active: moved, over }: DragEndEvent) {
    setDragged(null);
    if (!over || moved.id === over.id) return;
    const section = (key: string) => SECTIONS.findIndex(({ includes }) => includes(byKey.get(key)!));
    if (section(String(moved.id)) !== section(String(over.id))) return;
    const keys = roots.map((node) => node.category.key);
    void saveOrder(arrayMove(keys, keys.indexOf(String(moved.id)), keys.indexOf(String(over.id))));
  }

  const draggedNode = dragged ? roots.find((node) => node.category.key === dragged) : undefined;
  const panelShown = !!activeNode || !!query;

  let panel: ReactNode;
  if (query) {
    panel = hits.length ? (
      <>
        <p className="px-2 pb-2 text-[11px] font-semibold tracking-wide text-muted uppercase">Wyniki</p>
        {hits.map((category) => (
          <CategoryOption
            key={category.key}
            category={category}
            subtitle={trail(category)}
            selected={category.key === value}
            onSelect={() => choose(category.key)}
          />
        ))}
      </>
    ) : (
      <button
        type="button"
        onClick={() => setEditor({ parent: null, label: term.trim() })}
        className="flex min-h-10 w-full items-center gap-2.5 rounded-[10px] px-2 text-left text-sm font-medium text-accent hover:bg-accent-soft"
      >
        <Plus size={17} /> Utwórz „{term.trim()}”
      </button>
    );
  } else if (activeNode) {
    const root = activeNode.category;
    panel = (
      <>
        <div className="flex items-center gap-2 px-1 pb-2">
          <button
            type="button"
            aria-label="Wróć"
            onClick={() => setActive(null)}
            className="grid size-7 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink"
          >
            <ChevronLeft size={16} />
          </button>
          <FullTextOnHover text={root.label} className="min-w-0 flex-1 truncate font-semibold" />
          <button
            type="button"
            aria-label={`Edytuj kategorię ${root.label}`}
            onClick={() => setEditor({ category: root })}
            className="grid size-7 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink"
          >
            <Pencil size={15} />
          </button>
        </div>
        <CategoryOption category={root} selected={root.key === value} onSelect={() => choose(root.key)} />
        {activeNode.children.length > 0 && (
          <div className="mt-0.5 ml-5.5 flex flex-col gap-0.5 border-l-[1.5px] border-line pl-2.5">
            {descendants(activeNode).map(({ category, depth }) => (
              <CategoryOption
                key={category.key}
                category={category}
                depth={depth}
                selected={category.key === value}
                onSelect={() => choose(category.key)}
              />
            ))}
          </div>
        )}
      </>
    );
  } else if (!arranging && recent.length) {
    panel = (
      <>
        <p className="px-2 pb-2 text-[11px] font-semibold tracking-wide text-muted uppercase">Ostatnio używane</p>
        {recent.map((category) => (
          <CategoryOption
            key={category.key}
            category={category}
            subtitle={trail(category)}
            selected={category.key === value}
            onSelect={() => choose(category.key)}
          />
        ))}
      </>
    );
  }

  return (
    <Tooltip.Provider delayDuration={300}>
      <Dialog.Root open={open} onOpenChange={reset}>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label={label}
                className={`flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm text-ink transition data-[state=open]:border-accent ${inline ? "border-transparent bg-transparent hover:border-line hover:bg-surface [&>svg:last-child]:opacity-0 hover:[&>svg:last-child]:opacity-100 data-[state=open]:[&>svg:last-child]:opacity-100" : "border-line bg-surface hover:border-accent/40"}`}
              >
                <CategoryIcon categoryKey={value} customIcon={selected?.icon} customColor={selected?.color} />
                <span className="min-w-0 flex-1 truncate">{selected?.label ?? "Do przypisania"}</span>
                <ChevronDown size={16} className="shrink-0 text-muted" />
              </button>
            </Dialog.Trigger>
          </Tooltip.Trigger>
          {rationale && (
            <Tooltip.Portal>
              <Tooltip.Content side="bottom" align="start" sideOffset={6} className={TOOLTIP_CLASS}>
                {rationale}
              </Tooltip.Content>
            </Tooltip.Portal>
          )}
        </Tooltip.Root>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-60 bg-slate-950/35 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in motion-reduce:animate-none" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed top-1/2 left-1/2 z-60 flex max-h-[calc(100dvh-2rem)] w-[min(55rem,calc(100vw-2rem))] -translate-1/2 flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 motion-reduce:animate-none"
          >
            <header className="flex items-center gap-2.5 pt-3.5 pr-4 pb-2 pl-5.5">
              <Dialog.Title className="flex min-w-0 flex-1 items-baseline gap-2.5 text-[17px] font-semibold">
                <span className="truncate">{subject?.title ?? label}</span>
                {subject?.amount && (
                  <span className="shrink-0 font-medium text-muted tabular-nums">{subject.amount}</span>
                )}
              </Dialog.Title>
              {subject?.date && <span className="shrink-0 text-[13px] text-muted tabular-nums">{subject.date}</span>}
              <Dialog.Close
                aria-label="Zamknij"
                className="grid size-8.5 shrink-0 place-items-center rounded-lg text-muted hover:bg-accent-soft"
              >
                <X size={18} />
              </Dialog.Close>
            </header>

            <div className="relative grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_17.5rem]">
              <div className="flex min-h-0 flex-col overflow-y-auto px-3.5 pt-2.5 pb-3.5">
                <div className="flex items-center gap-2 px-1.5 pt-0.5 pb-1.5">
                  <label className="flex w-60 max-w-full min-w-0 items-center gap-2 rounded-[9px] bg-surface-muted px-2.5 py-1.5 text-[13px] text-muted focus-within:ring-2 focus-within:ring-accent/40">
                    <Search size={14} className="shrink-0" />
                    <input
                      autoFocus
                      value={term}
                      onChange={(event) => {
                        setTerm(event.target.value);
                        setActive(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" || !query) return;
                        event.preventDefault();
                        if (hits[0]) choose(hits[0].key);
                        else setEditor({ parent: null, label: term.trim() });
                      }}
                      aria-label="Szukaj kategorii"
                      placeholder="Szukaj…"
                      className="min-w-0 flex-1 rounded-none! border-0! bg-transparent! p-0! text-[13px]! text-ink outline-none placeholder:text-muted"
                    />
                  </label>
                  <button
                    type="button"
                    aria-pressed={arranging}
                    onClick={() => {
                      setArranging(!arranging);
                      setActive(null);
                    }}
                    className="ml-auto rounded-md px-2 py-1 text-xs text-muted hover:bg-accent-soft hover:text-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
                  >
                    {arranging ? "Gotowe" : "Uporządkuj"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditor({ parent: null, label: "" })}
                    className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap text-accent hover:bg-accent-soft"
                  >
                    <Plus size={14} /> Nowa kategoria
                  </button>
                </div>
                <Notice error={error} />
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={({ active: moved }) => setDragged(String(moved.id))}
                  onDragCancel={() => setDragged(null)}
                  onDragEnd={moveTile}
                >
                  {SECTIONS.map(({ name, includes }) => {
                    const nodes = roots.filter((node) => includes(node.category));
                    if (!nodes.length) return null;
                    return (
                      <section key={name} className={panelShown ? "max-md:invisible" : undefined}>
                        <h3 className="px-1.5 pt-1 pb-0.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
                          {name}
                        </h3>
                        <SortableContext items={nodes.map((node) => node.category.key)} strategy={rectSortingStrategy}>
                          <div className="mb-1 grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-x-0.5 gap-y-1.5 short:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] short:gap-y-0.5">
                            {nodes.map((node) => (
                              <RootTile
                                key={node.category.key}
                                node={node}
                                arranging={arranging}
                                highlighted={active === node.category.key && !query}
                                picked={pickedRoot === node.category.key}
                                faded={
                                  !!query &&
                                  !matches(node.category) &&
                                  !descendants(node).some(({ category }) => matches(category))
                                }
                                onOpen={() => {
                                  setActive(node.category.key);
                                  setTerm("");
                                }}
                              />
                            ))}
                          </div>
                        </SortableContext>
                      </section>
                    );
                  })}
                  {/* The dialog is positioned with a transform, which would offset a fixed overlay inside it. */}
                  {createPortal(
                    <DragOverlay zIndex={80}>
                      {draggedNode && (
                        <div
                          style={tintOf(draggedNode.category)}
                          className="flex size-full cursor-grabbing flex-col items-center gap-1.5 rounded-xl border border-accent/45 bg-surface px-0.5 pt-2 pb-1.5 text-center text-xs leading-tight shadow-lg short:flex-row short:pl-2.5"
                        >
                          <span className="grid h-10 place-items-center short:h-6 [&>svg]:size-6.5 short:[&>svg]:size-5">
                            <CategoryIcon
                              categoryKey={draggedNode.category.key}
                              customIcon={draggedNode.category.icon}
                              customColor={draggedNode.category.color}
                            />
                          </span>
                          <span className="line-clamp-2 text-balance">{draggedNode.category.label}</span>
                        </div>
                      )}
                    </DragOverlay>,
                    document.body,
                  )}
                </DndContext>
              </div>

              <div
                className={`mr-3.5 mb-3.5 flex min-h-0 flex-col overflow-y-auto rounded-2xl bg-[color-mix(in_srgb,var(--color-surface-muted)_55%,var(--color-surface))] p-3 max-md:absolute max-md:inset-x-3.5 max-md:top-12 max-md:bottom-0 max-md:mr-0 ${panelShown ? "" : "max-md:hidden"}`}
              >
                <div key={activeNode?.category.key ?? (query ? "search" : "recent")} className="flex flex-col gap-0.5 animate-in fade-in duration-150 motion-reduce:animate-none">
                  {panel}
                </div>
                <div className="mt-auto flex flex-col gap-1 pt-3">
                  {activeNode && (
                    <button
                      type="button"
                      onClick={() => setEditor({ parent: activeNode.category, label: "" })}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-muted/35 p-2.5 text-[13px] font-medium text-muted hover:border-accent hover:bg-accent-soft hover:text-accent"
                    >
                      <Plus size={15} /> Nowa podkategoria
                    </button>
                  )}
                  {value && !arranging && (
                    <button
                      type="button"
                      onClick={() => choose("")}
                      className="self-end rounded-md px-2 py-1 text-xs text-muted hover:bg-accent-soft hover:text-accent"
                    >
                      Usuń kategorię
                    </button>
                  )}
                </div>
              </div>
            </div>

            {proposal && (
              <div className="mx-3.5 mb-3.5 flex items-center gap-3 rounded-2xl bg-accent-soft py-2.5 pr-2.5 pl-4 short:py-1.5">
                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <div className="flex min-w-0 flex-1 items-center gap-2 self-stretch text-sm">
                      <b className="truncate font-semibold">{proposal.label}</b>
                      {suggestion?.confidence != null && (
                        <span className="text-[12.5px] text-muted tabular-nums">
                          {Math.round(suggestion.confidence * 100)}%
                        </span>
                      )}
                    </div>
                  </Tooltip.Trigger>
                  {suggestion?.rationale && (
                    <Tooltip.Portal>
                      <Tooltip.Content side="top" align="start" sideOffset={8} className={TOOLTIP_CLASS}>
                        {suggestion.rationale}
                      </Tooltip.Content>
                    </Tooltip.Portal>
                  )}
                </Tooltip.Root>
                <button
                  type="button"
                  onClick={() => choose(proposal.key)}
                  className={value === proposal.key ? "btn border-transparent text-accent" : "btn-primary"}
                >
                  {value === proposal.key ? "Wybrana" : "Wybierz"}
                </button>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
        {editor && (
          <CategoryEditor
            target={editor}
            categories={categories}
            onClose={() => setEditor(null)}
            onSaved={(category, created) => {
              setEditor(null);
              // Categories travel inside most page payloads, so every cached page must reload them.
              void queryClient.invalidateQueries();
              if (created) choose(category.key);
            }}
          />
        )}
      </Dialog.Root>
    </Tooltip.Provider>
  );
}
