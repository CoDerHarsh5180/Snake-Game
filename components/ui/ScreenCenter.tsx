import { cn } from "./cn"

/** Centers its content in the available space (menu, game over, empty states). */
export function ScreenCenter({
  className,
  children,
  ...props
}: React.ComponentPropsWithRef<"div">) {
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center", className)} {...props}>
      {children}
    </div>
  )
}
