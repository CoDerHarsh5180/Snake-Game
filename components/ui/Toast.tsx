"use client"

import { createContext, use, useCallback, useMemo, useRef, useState } from "react"
import { Toast as RadixToast } from "radix-ui"
import { AnimatePresence, motion } from "motion/react"
import { X } from "lucide-react"
import { transition } from "@/lib/motion"
import { cn } from "./cn"
import { IconButton } from "./IconButton"
import { panel } from "./surface"

type ToastVariant = "default" | "success" | "danger"
export type ToastInput = { title: string; description?: string; variant?: ToastVariant }
type ToastItem = ToastInput & { id: number }

const ToastContext = createContext<{ toast: (t: ToastInput) => void } | null>(null)

const accentBar: Record<ToastVariant, string> = {
  default: "border-l-accent",
  success: "border-l-success",
  danger: "border-l-danger",
}

/** Mount once near the root. Call `useToast().toast({ title })` from anywhere below it. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const toast = useCallback((t: ToastInput) => {
    setItems((prev) => [...prev, { ...t, id: ++nextId.current }])
  }, [])
  const remove = useCallback((id: number) => setItems((prev) => prev.filter((i) => i.id !== id)), [])
  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext value={value}>
      <RadixToast.Provider swipeDirection="right" duration={4000}>
        {children}
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <RadixToast.Root
              key={t.id}
              asChild
              forceMount
              open
              onOpenChange={(open) => {
                if (!open) remove(t.id)
              }}
            >
              <motion.li
                layout
                initial={{ opacity: 0, x: 48 }}
                animate={{ opacity: 1, x: 0, transition: transition.spring }}
                exit={{ opacity: 0, x: 48, transition: transition.fast }}
                className={cn(panel, "relative list-none border-l-8 p-4 pr-12", accentBar[t.variant ?? "default"])}
              >
                <RadixToast.Title className="font-display text-xs uppercase">{t.title}</RadixToast.Title>
                {t.description ? (
                  <RadixToast.Description className="mt-1 font-body text-fg-muted">{t.description}</RadixToast.Description>
                ) : null}
                <RadixToast.Close asChild>
                  <IconButton aria-label="Dismiss" size="sm" icon={<X className="size-4" />} className="absolute right-2 top-2" />
                </RadixToast.Close>
              </motion.li>
            </RadixToast.Root>
          ))}
        </AnimatePresence>
        <RadixToast.Viewport className="fixed bottom-0 right-0 z-toast m-0 flex w-full max-w-sm list-none flex-col gap-3 p-4 outline-none" />
      </RadixToast.Provider>
    </ToastContext>
  )
}

export function useToast() {
  const ctx = use(ToastContext)
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>")
  return ctx
}
