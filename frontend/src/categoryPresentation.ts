import { useMemo } from "react";
import type { Category, Meta } from "./domain";
import { useResource } from "./hooks";

export const palette = [
  "#24846c",
  "#728ddd",
  "#df9d51",
  "#cf7294",
  "#789eae",
  "#a18ac3",
  "#9caa63",
  "#d48164",
];
const categoryColors: Record<string, string> = {
  food: palette[0],
  transport: palette[1],
  shopping: palette[2],
  entertainment: palette[3],
  travel: palette[4],
  housing: palette[5],
  health: palette[6],
  subscriptions: palette[7],
  uncategorized_expense: "#a0a8ae",
};
export function nodeColor(key: string, customColor?: string | null): string {
  if (customColor) return customColor;
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  const family = key === "groceries" ? "food" : key.split("_")[0];
  return (
    categoryColors[key] ??
    categoryColors[family] ??
    palette[Math.abs(hash) % palette.length]
  );
}

export const swatches = [
  "#e15b64",
  "#d48164",
  "#ec8b3a",
  "#df9d51",
  "#d1b246",
  "#9caa63",
  "#58a86b",
  "#24846c",
  "#2aa3a0",
  "#789eae",
  "#4b9fd6",
  "#728ddd",
  "#5d6fe0",
  "#a18ac3",
  "#9566d6",
  "#cf7294",
  "#de68ab",
  "#8f8379",
];

export function useCategoryStyle() {
  const { data } = useResource<Meta>("/meta");
  return useMemo(() => {
    const byKey = new Map<string, Category>(
      (data?.categories ?? []).map((category) => [category.key, category]),
    );
    return (key: string | null | undefined) => {
      const category = key ? byKey.get(key) : undefined;
      return { categoryKey: key, customIcon: category?.icon, customColor: category?.color };
    };
  }, [data]);
}
