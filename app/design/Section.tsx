export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="flex flex-col gap-4">
      <h2 id={`${id}-h`} className="font-display text-xs uppercase text-hud-text border-b-2 border-border pb-2">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-mono text-lg text-fg-muted">{title}</h3>
      {children}
    </div>
  )
}
