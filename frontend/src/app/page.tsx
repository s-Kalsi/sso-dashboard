import { auth0 } from "../lib/auth0";
import { redirect } from "next/navigation";

function decodeJwt(token: string) {
  const payload = token.split(".")[1];
  const decoded = Buffer.from(payload, "base64").toString("utf-8");
  return JSON.parse(decoded);
}

export default async function Home() {
  const session = await auth0.getSession();

  if (session) {
    const idToken = session.tokenSet.idToken;

    if (!idToken) {
      redirect("/dashboard");
    }

    const idTokenClaims = decodeJwt(idToken);
    const roles: string[] = idTokenClaims["https://sso-dashboard.com/roles"] || [];

    if (roles.includes("super_admin")) {
      redirect("/admin");
    } else {
      redirect("/dashboard");
    }
  }

  const orgId = process.env.NEXT_PUBLIC_DEFAULT_ORG_ID;

  return (
  <main className="relative flex min-h-screen items-center justify-center bg-[#EEE0CC] px-4">
    {/* Card with a refined, subtle shadow */}
    <div className="absolute top-[10%] right-[30%] w-12 h-12 border border-[#0A2947]/10 rounded rotate-12"></div>
    <div className="absolute top-[5%] left-[50%] w-2 h-32 bg-[#0A2947]/5 rounded-full"></div>
    <div className="absolute top-20 left-20 w-32 h-32 border border-[#8FDDDF]/100 rounded-lg"></div>
    <div className="absolute bottom-20 right-20 w-64 h-64 border border-[#0A2947]/20 rounded-full"></div>
    <div className="absolute top-1/4 right-[15%] w-3 h-3 bg-[#aa6a51]/30 rounded-full"></div>
    <div className="absolute top-0 left-1/4 w-px h-full bg-[#0A2947]/10"></div>
    <div className="absolute top-1/2 left-0 w-full h-px bg-[#0A2947]/10"></div>
    <div className="absolute -top-20 -right-20 w-96 h-96 border-[0.5px] border-[#0A2947]/10 rounded-full"></div>
    <div className="absolute bottom-20 left-20 flex flex-col gap-2">
      <div className="w-16 h-16 border border-[#0A2947]/10 rounded-lg rotate-45"></div>
      <div className="w-16 h-16 border border-[#0A2947]/10 rounded-lg rotate-45 -mt-8 ml-8"></div>
      <div className="w-12 h-12 border border-[#0A2947]/10 rounded-lg rotate-45 -mt-12 "></div>
    </div>
    <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#aa6a51] rounded-full mix-blend-multiply filter blur-[128px] opacity-10 animate-pulse z-0"></div>
    <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#aa6a51] rounded-full mix-blend-multiply filter blur-[150px] opacity-10 animate-pulse z-0 delay-1000"></div>
    <div className="relative z-10 flex w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_#0A2947]">

      {/* Left panel - Retaining your darker branding theme */}
      <div className="relative hidden w-3/5 overflow-hidden bg-[#111844] p-12 lg:flex lg:flex-col lg:justify-between">
        
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-steel-500 opacity-15" />
        <div className="absolute -bottom-1 -left-10 h-40 w-40 rounded-full bg-sage-500 opacity-15" />

        <div className="relative">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-steel-500/30 bg-steel-500/10 px-3 py-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#95CCDD]" />
            <span className="font-mono text-[12px] uppercase tracking-widest text-[#EEEEEE]">VICTORIA COOKWELL</span>
          </div>

          <h1 className="text-4xl font-semibold leading-tight text-white">
            Organised <br /> 
            <span className="text-[#8FDDDF]">Production data</span>
          </h1>

          <p className="mt-5 text-sm leading-relaxed text-[#EEEEEE]">
            A secure, real-time dashboard for tracking production and dispatch.
          </p>

          <div className="mt-10 flex flex-col gap-4">
            {[
              { text: "Isolated per-client data.", color: "bg-sage-500" },
              { text: "Live production vs dispatch charts", color: "bg-steel-500" },
              { text: "Filter by SKU, date range, and more", color: "bg-amber-500" },
            ].map((f) => (
              <div key={f.text} className="flex items-center gap-3">
                <span className={`h-1.5 w-1.5 rounded-full ${f.color}`} />
                <span className="text-xs text-[#D3D4C0]">{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[11px] text-white/40">© 2026 VICTORIA COOKWELL. All rights reserved.</p>
      </div>

      {/* Right panel - Light, clean, and high contrast */}
      <div className="flex w-full flex-col justify-center bg-[#F5EEDC] px-8 py-12 lg:w-2/5">
        <div className="mb-8 flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-950">
            <span className="text-xs text-[#F5EEDC] font-mono">VC</span>
          </div>
          <span className="text-sm font-semibold text-slate-900">Client Login</span>
        </div>

        <h2 className="text-3xl font-bold text-slate-950">Welcome</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">Sign in to access your dashboard. Access is restricted to authorised users only.</p>

        <div className="mt-8 flex flex-col gap-3">
          <a href={`/auth/login?organization=${orgId}`} className="flex items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-100">
            {/* Google Icon SVG */}
            Continue with Google
          </a>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-950" />
            <span className="text-xs text-slate-500">or</span>
            <div className="h-px flex-1 bg-slate-950" />
          </div>

          <a 
            href={`/auth/login?organization=${orgId}`} 
            className="flex items-center justify-center rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition-all duration-300 hover:bg-slate-900 hover:shadow-[0_0_15px_rgba(0,0,0,0.2)] active:scale-[0.98]">
            Log in with email
          </a>
        </div>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-500">
          By signing in you agree to the terms of service and privacy policy. Access is granted by the organisation admin only.
        </p>
      </div>
    </div>
  </main>
);
}