import { VisuallyHidden as RadixVisuallyHidden } from "radix-ui"

/** Content for screen readers only. */
export function VisuallyHidden(props: React.ComponentPropsWithRef<typeof RadixVisuallyHidden.Root>) {
  return <RadixVisuallyHidden.Root {...props} />
}
