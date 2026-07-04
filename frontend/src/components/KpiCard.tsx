export default function KpiCard({
  label,
  value,
  accent = "ink",
}: {
  label: string;
  value: string;
  accent?: "ink" | "steel" | "sage" | "amber";
}) {
  const accentClasses: Record<string, string> = {
    ink: "text-ink",
    steel: "text-steel-500",
    sage: "text-sage-500",
    amber: "text-amber-500",
  };

  return (
    <div className="rounded-xl border border-slate-950/8 bg-white px-5 py-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-ink/50">
        {label}
      </p>
      <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${accentClasses[accent]}`}>
        {value}
      </p>
    </div>
  );
}