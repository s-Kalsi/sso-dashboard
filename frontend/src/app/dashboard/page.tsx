import { auth0 } from "../../lib/auth0";
import { redirect } from "next/navigation";
import BalancePill from "../../components/BalancePill";
import KpiCard from "../../components/KpiCard";
import FilterBar from "../../components/FilterBar";
import TrendChart from "../../components/TrendChart";
import BalanceBarChart from "../../components/BalanceBarChart";

interface DashboardData {
  client: string;
  sales: any[];
  inventory: any[];
  availableSkus: string[];
}

async function getDashboardData(
  accessToken: string,
  searchParams: { from?: string; to?: string; skus?: string }
): Promise<DashboardData | null> {
  try {
    const params = new URLSearchParams();
    if (searchParams.from) params.set("from", searchParams.from);
    if (searchParams.to) params.set("to", searchParams.to);
    if (searchParams.skus) params.set("skus", searchParams.skus);

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/dashboard/data?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      console.error("Backend error:", res.status, await res.text());
      return null;
    }

    return res.json();
  } catch (err) {
    console.error("Fetch error:", err);
    return null;
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });
}

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; skus?: string }>;
}) {
  const session = await auth0.getSession();

  if (!session) {
    redirect("/auth/login");
  }

  const params = await searchParams;
  const accessToken = session.tokenSet.accessToken;
  const data = await getDashboardData(accessToken, params);

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-6">
        <div className="max-w-sm text-center">
          <p className="font-mono text-xs uppercase tracking-wide text-amber-600">
            Connection issue
          </p>
          <h1 className="mt-2 text-lg font-semibold text-ink">
            Couldn&apos;t load your dashboard
          </h1>
          <p className="mt-2 text-sm text-ink/60">
            The data service didn&apos;t respond. Try refreshing, if this keeps
            happening, let your admin know.
          </p>
        </div>
      </main>
    );
  }

  const totalProduction = data.inventory.reduce((s, r) => s + r.total_production, 0);
  const totalDispatch = data.inventory.reduce((s, r) => s + r.total_dispatch, 0);
  const totalBalance = data.inventory.reduce((s, r) => s + r.balance, 0);
  const dispatchRate = totalProduction > 0 ? Math.round((totalDispatch / totalProduction) * 100) : 0;

  const selectedSkus = params.skus ? params.skus.split(",").filter(Boolean) : [];

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-slate-950/8 bg-slate-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-steel-100/60">
              Production dashboard
            </p>
            <h1 className="text-lg font-semibold text-white">{data.client}</h1>
          </div>
          <a href="/auth/logout" className="rounded-md border border-white/15 px-3 py-1.5 text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white">
            Log out
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <KpiCard label="Total production" value={totalProduction.toLocaleString()} accent="steel" />
          <KpiCard label="Total dispatched" value={totalDispatch.toLocaleString()} accent="sage" />
          <KpiCard label="In stock" value={totalBalance.toLocaleString()} accent="amber" />
          <KpiCard label="Dispatch rate" value={`${dispatchRate}%`} accent="ink" />
        </div>

        <div className="mt-8">
          <FilterBar
            availableSkus={data.availableSkus}
            initialFrom={params.from || ""}
            initialTo={params.to || ""}
            initialSkus={selectedSkus}
          />
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-950/8 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">
              Production vs dispatch
            </h2>
            <div className="mt-3 flex gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-ink/60">
                <span className="h-2 w-2 rounded-full bg-steel-500" /> Production
              </span>
              <span className="flex items-center gap-1.5 text-ink/60">
                <span className="h-2 w-2 rounded-full bg-sage-500" /> Dispatch
              </span>
            </div>
            <div className="mt-2">
              <TrendChart data={data.sales.map((r) => ({
                date: r.date,
                production: r.production_qty,
                dispatch: r.dispatch_qty,
              }))} />
            </div>
          </div>

          <div className="rounded-xl border border-slate-950/8 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">
              Top products by stock on hand
            </h2>
            <div className="mt-3">
              <BalanceBarChart data={data.inventory.map((r) => ({
                sku: r.sku,
                balance: r.balance,
              }))} />
            </div>
          </div>
        </div>

        <div className="mt-8" />

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">
            Recent production &amp; dispatch
          </h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-950/8 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-950/8 bg-slate-950/[0.02] text-left text-xs font-medium uppercase tracking-wide text-ink/50">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3 text-right">Production</th>
                    <th className="px-4 py-3 text-right">Dispatch</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sales.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink/40">
                        No records match these filters.
                      </td>
                    </tr>
                  ) : (
                    data.sales.map((row, i) => (
                      <tr key={i} className="border-b border-slate-950/5 last:border-0 hover:bg-slate-950/[0.015]">
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink/60">
                          {formatDate(row.date)}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-ink">{row.product_sku}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">
                          {row.production_qty.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">
                          {row.dispatch_qty.toLocaleString()}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <BalancePill balance={row.balance_after_dispatch} production={row.production_qty} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="mt-8 mb-12">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">
            Product summary
          </h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-950/8 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-950/8 bg-slate-950/[0.02] text-left text-xs font-medium uppercase tracking-wide text-ink/50">
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3 text-right">Total production</th>
                    <th className="px-4 py-3 text-right">Total dispatch</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {data.inventory.map((row, i) => (
                    <tr key={i} className="border-b border-slate-950/5 last:border-0 hover:bg-slate-950/[0.015]">
                      <td className="px-4 py-2.5 font-medium text-ink">{row.sku}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">
                        {row.total_production.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">
                        {row.total_dispatch.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <BalancePill balance={row.balance} production={row.total_production} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}