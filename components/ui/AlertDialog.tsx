"use client"

import { createContext, use } from "react"
import { AlertDialog as RadixAlert } from "radix-ui"
import { AnimatePresence, motion } from "motion/react"
import { fadeIn, popIn } from "@/lib/motion"
import { Button } from "./Button"
import { cn } from "./cn"
import { panel } from "./surface"
import { useControllable } from "./useControllable"

const OpenContext = createContext(false)

export type AlertDialogProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

/** Confirmation dialog ("Leave match?"). Cannot be dismissed by clicking outside. */
export function AlertDialog({ open, defaultOpen = false, onOpenChange, children }: AlertDialogProps) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen, onOpenChange)
  return (
    <OpenContext value={isOpen}>
      <RadixAlert.Root open={isOpen} onOpenChange={setOpen}>
        {children}
      </RadixAlert.Root>
    </OpenContext>
  )
}

export const AlertDialogTrigger = RadixAlert.Trigger

export function AlertDialogContent({
  title,
  description,
  cancelLabel = "Cancel",
  actionLabel = "Confirm",
  onAction,
  destructive = false,
  className,
}: {
  title: string
  description: string
  cancelLabel?: string
  actionLabel?: string
  onAction?: () => void
  destructive?: boolean
  className?: string
}) {
  const open = use(OpenContext)
  return (
    <AnimatePresence>
      {open ? (
        <RadixAlert.Portal forceMount>
          <div className="fixed inset-0 z-modal flex items-center justify-center p-4">
            <RadixAlert.Overlay asChild forceMount>
              <motion.div
                className="absolute inset-0 bg-surface/80"
                variants={fadeIn}
                initial="hidden"
                animate="visible"
                exit="exit"
              />
            </RadixAlert.Overlay>
            <RadixAlert.Content asChild forceMount>
              <motion.div
                variants={popIn}
                initial="hidden"
                animate="visible"
                exit="exit"
                className={cn(panel, "relative flex w-full max-w-sm flex-col gap-4 p-6", className)}
              >
                <RadixAlert.Title className="font-display text-sm uppercase">{title}</RadixAlert.Title>
                <RadixAlert.Description className="font-body text-fg-muted">{description}</RadixAlert.Description>
                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <RadixAlert.Cancel asChild>
                    <Button variant="secondary">{cancelLabel}</Button>
                  </RadixAlert.Cancel>
                  <RadixAlert.Action asChild>
                    <Button variant={destructive ? "danger" : "primary"} onClick={onAction}>
                      {actionLabel}
                    </Button>
                  </RadixAlert.Action>
                </div>
              </motion.div>
            </RadixAlert.Content>
          </div>
        </RadixAlert.Portal>
      ) : null}
    </AnimatePresence>
  )
}
