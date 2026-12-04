import * as Tooltip from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

export const TOOLTIP_CLASS =
  "z-80 max-w-85 rounded-lg bg-ink px-2.5 py-1.5 text-[12.5px] leading-snug text-surface shadow-xl data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in motion-reduce:animate-none";

export default function Hint({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="top" sideOffset={6} className={TOOLTIP_CLASS}>
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
