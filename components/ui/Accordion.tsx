"use client"

import { Accordion as RadixAccordion } from "radix-ui"
import { ChevronDown } from "lucide-react"
import { cn } from "./cn"

/** Radix Accordion root: pass type="single" (optionally collapsible) or type="multiple". */
export function Accordion({ className, ...props }: React.ComponentProps<typeof RadixAccordion.Root>) {
  return <RadixAccordion.Root className={cn("rounded-md overflow-hidden border-2 border-border-strong bg-surface-raised", className)} {...props} />
}

/** Height animates with CSS keyframes (Radix exposes the content height as a CSS variable). */
export function AccordionItem({
  value,
  title,
  children,
  className,
}: {
  value: string
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <RadixAccordion.Item value={value} className={cn("border-b-2 border-border last:border-b-0", className)}>
      <RadixAccordion.Header className="flex">
        <RadixAccordion.Trigger
          className={cn(
            "group flex flex-1 items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer",
            "font-display text-[10px] uppercase hover:bg-surface",
          )}
        >
          {title}
          <ChevronDown className="size-4 transition-transform duration-fast group-data-[state=open]:rotate-180" />
        </RadixAccordion.Trigger>
      </RadixAccordion.Header>
      <RadixAccordion.Content className="overflow-hidden data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up">
        <div className="px-4 pb-4 font-body text-fg-muted">{children}</div>
      </RadixAccordion.Content>
    </RadixAccordion.Item>
  )
}
