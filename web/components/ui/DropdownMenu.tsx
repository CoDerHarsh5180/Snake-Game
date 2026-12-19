"use client"

import { createContext, use } from "react"
import { DropdownMenu as RadixMenu } from "radix-ui"
import { AnimatePresence, motion } from "motion/react"
import { popIn } from "@/lib/motion"
import { cn } from "./cn"
import { menuItem, panel } from "./surface"
import { useControllable } from "./useControllable"

const OpenContext = createContext(false)

export function DropdownMenu({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen, onOpenChange)
  return (
    <OpenContext value={isOpen}>
      <RadixMenu.Root open={isOpen} onOpenChange={setOpen}>
        {children}
      </RadixMenu.Root>
    </OpenContext>
  )
}

export const DropdownMenuTrigger = RadixMenu.Trigger

export function DropdownMenuContent({
  className,
  align = "start",
  children,
}: {
  className?: string
  align?: "start" | "center" | "end"
  children: React.ReactNode
}) {
  const open = use(OpenContext)
  return (
    <AnimatePresence>
      {open ? (
        <RadixMenu.Portal forceMount>
          <RadixMenu.Content asChild forceMount align={align} sideOffset={6}>
            <motion.div
              variants={popIn}
              initial="hidden"
              animate="visible"
              exit="exit"
              className={cn(panel, "z-toast min-w-44 p-1", className)}
            >
              {children}
            </motion.div>
          </RadixMenu.Content>
        </RadixMenu.Portal>
      ) : null}
    </AnimatePresence>
  )
}

export function DropdownMenuItem({
  className,
  destructive,
  ...props
}: React.ComponentPropsWithRef<typeof RadixMenu.Item> & { destructive?: boolean }) {
  return (
    <RadixMenu.Item
      className={cn(menuItem, destructive && "text-danger data-[highlighted]:bg-danger data-[highlighted]:text-danger-contrast", className)}
      {...props}
    />
  )
}

export function DropdownMenuLabel({ className, ...props }: React.ComponentPropsWithRef<typeof RadixMenu.Label>) {
  return <RadixMenu.Label className={cn("px-3 py-1.5 font-display text-[10px] uppercase text-fg-muted", className)} {...props} />
}

export function DropdownMenuSeparator({ className, ...props }: React.ComponentPropsWithRef<typeof RadixMenu.Separator>) {
  return <RadixMenu.Separator className={cn("my-1 h-0.5 bg-border", className)} {...props} />
}
