"use client"

import { createContext, use, useId } from "react"
import { Tabs as RadixTabs } from "radix-ui"
import { motion } from "motion/react"
import { transition } from "@/lib/motion"
import { cn } from "./cn"
import { useControllable } from "./useControllable"

const TabsContext = createContext<{ value: string; id: string } | null>(null)

export function Tabs({
  value,
  defaultValue = "",
  onValueChange,
  className,
  children,
}: {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  className?: string
  children: React.ReactNode
}) {
  const [current, setCurrent] = useControllable(value, defaultValue, onValueChange)
  const id = useId()
  return (
    <TabsContext value={{ value: current, id }}>
      <RadixTabs.Root value={current} onValueChange={setCurrent} className={cn("flex flex-col gap-4", className)}>
        {children}
      </RadixTabs.Root>
    </TabsContext>
  )
}

export function TabsList({ className, ...props }: React.ComponentPropsWithRef<typeof RadixTabs.List>) {
  return <RadixTabs.List className={cn("flex flex-wrap border-b-2 border-border", className)} {...props} />
}

export function TabsTrigger({ value, children, className, ...props }: React.ComponentPropsWithRef<typeof RadixTabs.Trigger>) {
  const ctx = use(TabsContext)
  const active = ctx?.value === value
  return (
    <RadixTabs.Trigger
      value={value}
      className={cn(
        "relative px-4 py-3 font-display text-[10px] uppercase cursor-pointer text-fg-muted",
        "hover:text-fg data-[state=active]:text-fg data-[disabled]:opacity-50 data-[disabled]:pointer-events-none",
        className,
      )}
      {...props}
    >
      {children}
      {active ? (
        <motion.span
          layoutId={`tab-indicator-${ctx?.id}`}
          className="absolute inset-x-0 -bottom-0.5 h-1 bg-accent"
          transition={transition.spring}
        />
      ) : null}
    </RadixTabs.Trigger>
  )
}

export function TabsContent({ value, className, children, ...props }: React.ComponentPropsWithRef<typeof RadixTabs.Content>) {
  return (
    <RadixTabs.Content value={value} asChild {...props}>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition.base}
        className={cn("font-body", className)}
      >
        {children}
      </motion.div>
    </RadixTabs.Content>
  )
}
