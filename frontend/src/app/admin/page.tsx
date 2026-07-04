import { auth0 } from "../../lib/auth0";
import { redirect } from "next/navigation";
import CreateClientPanel from "../../components/CreateClientPanel";

function decodeJwt(token: string) {
  const payload = token.split(".")[1];
  const decoded = Buffer.from(payload, "base64").toString("utf-8");
  return JSON.parse(decoded);
}

interface Client {
  id: number;
  name: string;
  auth0_org_id: string;
  db_name: string;
  domain: string;
  created_at: string;
}

async function getClients(accessToken: string): Promise<Client[]> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/clients`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("Backend error:", res.status, await res.text());
      return [];
    }

    return res.json();
  } catch (err) {
    console.error("Fetch error:", err);
    return [];
  }
}

export default async function AdminPage() {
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
  const clients = await getClients(accessToken);

  return (
    <main className="min-h-screen bg-paper">
      <header className="border-b border-slate-950/8 bg-slate-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-steel-100/60">Super admin</p>
            <h1 className="text-lg font-semibold text-white">All clients</h1>
          </div>
          <a href="/auth/logout" className="rounded-md border border-white/15 px-3 py-1.5 text-sm font-medium text-white/80 transition hover:border-white/30 hover:text-white">Log out</a>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-8">
        <CreateClientPanel accessToken={accessToken} />

        <div className="overflow-hidden rounded-xl border border-slate-950/8 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-950/8 bg-slate-950/[0.02] text-left text-xs font-medium uppercase tracking-wide text-ink/50">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Domain</th>
                  <th className="px-4 py-3">Org ID</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {clients.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink/40">No clients yet. Create your first one above.</td>
                  </tr>
                ) : (
                  clients.map((client) => (
                    <tr key={client.id} className="border-b border-slate-950/5 last:border-0 hover:bg-slate-950/[0.015]">
                      <td className="px-4 py-3 font-medium text-ink">{client.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-ink/60">{client.domain}</td>
                      <td className="px-4 py-3 font-mono text-xs text-ink/60">{client.auth0_org_id}</td>
                      <td className="px-4 py-3 text-ink/60">{new Date(client.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-right">
                        <a href={`/admin/${client.id}`} className="font-medium text-steel-500 hover:text-steel-600">View / manage</a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}