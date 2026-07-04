"use client";

import { useState } from "react";

export default function CreateClientForm({ accessToken }: { accessToken: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/clients/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ name, email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setIsError(true);
        setMessage(`${data.error}${data.details ? ` — ${JSON.stringify(data.details)}` : ""}`);
      } else {
        setMessage(data.message);
        setName("");
        setEmail("");
        setTimeout(() => window.location.reload(), 2000);
      }
    } catch (err) {
      setIsError(true);
      setMessage("Request failed. Check console.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h3 className="text-sm font-semibold uppercase tracking-wide text-ink/60">
        Create new client
      </h3>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">
            Client name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Acme Pets"
            className="mt-1 w-56 rounded-md border border-slate-950/15 px-3 py-1.5 text-sm text-ink focus:border-steel-500 focus:outline-none focus:ring-1 focus:ring-steel-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">
            Client email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="owner@acmepets.com"
            className="mt-1 w-64 rounded-md border border-slate-950/15 px-3 py-1.5 text-sm text-ink focus:border-steel-500 focus:outline-none focus:ring-1 focus:ring-steel-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-steel-500 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-steel-600 disabled:opacity-50"
        >
          {loading ? "Creating…" : "Create client"}
        </button>
      </form>

      {message && (
        <p className={`mt-3 text-sm ${isError ? "text-amber-600" : "text-sage-600"}`}>
          {message}
        </p>
      )}
    </div>
  );
}