import { auth0 } from "../../../lib/auth0";
import { redirect } from "next/navigation";
import BalancePill from "../../../components/BalancePill";
import KpiCard from "../../../components/KpiCard";
import FilterBar from "../../../components/FilterBar";
import TrendChart from "../../../components/TrendChart";
import BalanceBarChart from "../../../components/BalanceBarChart";
import AddEntryForm from "../../../components/AddEntryForm";
import DeleteEntryButton from "../../../components/DeleteEntryButton";
import AddProductForm from "../../../components/AddProductForm";
import DeleteClientButton from "../../../components/DeleteClientButton";

function decodeJwt(token: string) {
  const payload = token.split(".")[1];
  const decoded = Buffer.from(payload, "base64").toString("utf-8");
  return JSON.parse(decoded);
}

interface ClientDetail {
  client: string;
  sales: any[];
  inventory: any[];
  availableSkus: string[];
}

async function getClientData(accessToken: string, clientId: string, searchParams: { from?: string; to?: string; skus?: string }): Promise<ClientDetail | null> {
  try {
    const params = new URLSearchParams();
    if (searchParams.from) params.set("from", searchParams.from);
    if (searchParams.to) params.set("to", searchParams.to);
    if (searchParams.skus) params.set("skus", searchParams.skus);

    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/clients/${clientId}/data?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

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

export default async function ClientDetailPage({ params, searchParams }: { params: Promise<{ clientId: string }>; searchParams: Promise<{ from?: string; to?: string; skus?: string }> }) {
  const { clientId } = await params;
  const sp = await searchParams;
  const session = await auth0.getSession();

  if (!session) {
    redirect("/auth/login");
  }

  const idToken = session.tokenSet.idToken;
  if (!idToken) {
    redirect("/dashboard");
  }

  const idTokenClaims = decodeJwt(idToken);
  const roles: string[] = idTokenClaims["https://sso-dashboard.com/roles"] || [];

  if (!roles.includes("super_admin")) {
    redirect("/dashboard");
  }

  const accessToken = session.tokenSet.accessToken;
  const data = await getClientData(accessToken, clientId, sp);

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-6">
        <div className="max-w-sm text-center">
          <a href="/admin" className="text-sm font-medium text-steel-500 hover:text-steel-600">← Back to all clients</a>
          <h1 className="mt-4 text-lg font-semibold text-ink">Couldn&apos;t load this client</h1>
          <p className="mt-2 text-sm text-ink/60">The data service didn&apos;t respond, or this client&apos;s database isn&apos;t set up yet.</p>
        </div>
      </main>
    );
  }

  const totalProduction = data.inventory.reduce((s, r) => s + r.total_production, 0);
  const totalDispatch = data.inventory.reduce((s, r) => s + r.total_dispatch, 0);
  const totalBalance = data.inventory.reduce((s, r) => s + r.balance, 0);
  const dispatchRate = totalProduction > 0 ? Math.round((totalDispatch / totalProduction) * 100) : 0;
  const selectedSkus = sp.skus ? sp.skus.split(",").filter(Boolean) : [];

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-slate-950/8 bg-slate-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <a href="/admin" className="font-mono text-[11px] uppercase tracking-widest text-steel-100/60 hover:text-steel-100">← All clients</a>
            <h1 className="text-lg font-semibold text-white">{data.client}</h1>
          </div>
          <a href="/auth/logout" className="rounded-md border border-white/15 px-3 py-1.5 text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white">Log out</a>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 pt-6">
        <DeleteClientButton accessToken={accessToken} clientId={clientId} clientName={data.client} />
      </div>

      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <KpiCard label="Total production" value={totalProduction.toLocaleString()} accent="steel" />
          <KpiCard label="Total dispatched" value={totalDispatch.toLocaleString()} accent="sage" />
          <KpiCard label="In stock" value={totalBalance.toLocaleString()} accent="amber" />
          <KpiCard label="Dispatch rate" value={`${dispatchRate}%`} accent="ink" />
        </div>

        <div className="mt-8">
          <FilterBar availableSkus={data.availableSkus} initialFrom={sp.from || ""} initialTo={sp.to || ""} initialSkus={selectedSkus} />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-950/8 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">Production vs dispatch</h2>
            <div className="mt-3 flex gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-ink/60"><span className="h-2 w-2 rounded-full bg-steel-500" /> Production</span>
              <span className="flex items-center gap-1.5 text-ink/60"><span className="h-2 w-2 rounded-full bg-sage-500" /> Dispatch</span>
            </div>
            <div className="mt-2">
              <TrendChart data={data.sales.map((r) => ({ date: r.date, production: r.production_qty, dispatch: r.dispatch_qty }))} />
            </div>
          </div>

          <div className="rounded-xl border border-slate-950/8 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">Top products by stock on hand</h2>
            <div className="mt-3">
              <BalanceBarChart data={data.inventory.map((r) => ({ sku: r.sku, balance: r.balance }))} />
            </div>
          </div>
        </div>
        <section className="mt-8 rounded-xl border border-slate-950/8 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">Add new entry</h2>
          <div className="mt-4">
            <AddEntryForm accessToken={accessToken} clientId={clientId} availableSkus={data.availableSkus} />
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">Recent production &amp; dispatch</h2>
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
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink/40">No records match these filters.</td>
                    </tr>
                  ) : (
                    data.sales.map((row, i) => (
                      <tr key={i} className="border-b border-slate-950/5 last:border-0 hover:bg-slate-950/[0.015]">
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink/60">{formatDate(row.date)}</td>
                        <td className="px-4 py-2.5 font-medium text-ink">{row.product_sku}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">{row.production_qty.toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">{row.dispatch_qty.toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-right"><div className="flex items-center justify-end gap-2"><BalancePill balance={row.balance_after_dispatch} production={row.production_qty} /><DeleteEntryButton accessToken={accessToken} clientId={clientId} entryId={row.id} kind="daily-data" /></div></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="mt-8 mb-12">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink/60">Product summary</h2>
          <div className="mt-3 rounded-xl border border-slate-950/8 bg-white p-4 shadow-sm">
            <AddProductForm accessToken={accessToken} clientId={clientId} />
          </div>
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
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">{row.total_production.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink/80">{row.total_dispatch.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right"><div className="flex items-center justify-end gap-2"><BalancePill balance={row.balance} production={row.total_production} /><DeleteEntryButton accessToken={accessToken} clientId={clientId} entryId={row.sku} kind="products" /></div></td>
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