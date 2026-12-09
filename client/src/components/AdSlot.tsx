type AdSlotProps = {
  label?: string;
  className?: string;
};

export default function AdSlot({ label = 'Advertisement space', className = '' }: AdSlotProps) {
  return (
    <aside
      className={`rounded-3xl border border-dashed border-accent/30 bg-accent/5 p-5 text-center ${className}`}
      aria-label={label}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Ad space</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Reserved for future Google AdSense placements. This space is intentionally separated from checkout and order buttons.
      </p>
    </aside>
  );
}
