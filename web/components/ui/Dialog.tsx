"use client"

import { createContext, use } from "react"
import { Dialog as RadixDialog } from "radix-ui"
import { AnimatePresence, motion } from "motion/react"
import { X } from "lucide-react"
import { fadeIn, popIn } from "@/lib/motion"
import { cn } from "./cn"
import { IconButton } from "./IconButton"
import { panel } from "./surface"
import { useControllable } from "./useControllable"

// Radix unmounts closed content immediately, which would skip exit animations. We track `open`
// ourselves and keep the content mounted (forceMount) inside AnimatePresence until it finishes.
const OpenContext = createContext(false)

export type DialogProps = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function Dialog({ open, defaultOpen = false, onOpenChange, children }: DialogProps) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen, onOpenChange)
  return (
    <OpenContext value={isOpen}>
      <RadixDialog.Root open={isOpen} onOpenChange={setOpen}>
        {children}
      </RadixDialog.Root>
    </OpenContext>
  )
}

export const DialogTrigger = RadixDialog.Trigger
export const DialogClose = RadixDialog.Close

export function DialogFooter({ className, ...props }: React.ComponentPropsWithRef<"div">) {
  return <div className={cn("flex flex-wrap justify-end gap-3 pt-2", className)} {...props} />
}

export function DialogContent({
  title,
  description,
  children,
  className,
  hideClose = false,
}: {
  title: string
  description?: string
  children?: React.ReactNode
  className?: string
  hideClose?: boolean
}) {
  const open = use(OpenContext)
  return (
    <AnimatePresence>
      {open ? (
        <RadixDialog.Portal forceMount>
          <div className="fixed inset-0 z-modal flex items-center justify-center p-4">
            <RadixDialog.Overlay asChild forceMount>
              <motion.div
                className="absolute inset-0 bg-surface/80"
                variants={fadeIn}
                initial="hidden"
                animate="visible"
                exit="exit"
              />
            </RadixDialog.Overlay>
            {/* No description: opt out of Radix's aria-describedby (it would point at nothing). */}
            <RadixDialog.Content asChild forceMount {...(description ? {} : { "aria-describedby": undefined })}>
              <motion.div
                variants={popIn}
                initial="hidden"
                animate="visible"
                exit="exit"
                className={cn(panel, "relative flex w-full max-w-md flex-col gap-4 p-6", className)}
              >
                <RadixDialog.Title className="font-display text-sm uppercase pr-10">{title}</RadixDialog.Title>
                {description ? (
                  <RadixDialog.Description className="font-body text-fg-muted">{description}</RadixDialog.Description>
                ) : null}
                {children}
                {hideClose ? null : (
                  <RadixDialog.Close asChild>
                    <IconButton aria-label="Close" size="sm" icon={<X className="size-4" />} className="absolute right-3 top-3" />
                  </RadixDialog.Close>
                )}
              </motion.div>
            </RadixDialog.Content>
          </div>
        </RadixDialog.Portal>
      ) : null}
    </AnimatePresence>
  )
}
