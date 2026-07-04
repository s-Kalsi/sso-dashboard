type Status = "cleared" | "low" | "high";

function getStatus(balance: number, production: number): Status {
  if (balance === 0) return "cleared";
  if (production === 0) return "high";
  const ratio = balance / production;
  return ratio > 0.3 ? "high" : "low";
}

const styles: Record<Status, string> = {
  cleared: "bg-sage-50 text-sage-600",
  low: "bg-amber-50 text-amber-600",
  high: "bg-steel-50 text-steel-600",
};

const labels: Record<Status, string> = {
  cleared: "Cleared",
  low: "In stock",
  high: "Surplus",
};

export default function BalancePill({
  balance,
  production,
}: {
  balance: number;
  production: number;
}) {
  const status = getStatus(balance, production);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium font-mono tabular-nums ${styles[status]}`}
    >
      <span className="font-sans">{balance.toLocaleString()}</span>
      <span className="opacity-70">{labels[status]}</span>
    </span>
  );
}