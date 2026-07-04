"use client";

import { useState } from "react";

export default function AddProductForm({
  accessToken,
  clientId,
}: {
  accessToken: string;
  clientId: string;
}) {
  const [sku, setSku] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/clients/${clientId}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ sku }),
      });

      const data = await res.json();

      if (!res.ok) {
        setIsError(true);
        setMessage(data.error || "Failed to add product");
      } else {
        setMessage(`${sku} added`);
        setSku("");
        setTimeout(() => window.location.reload(), 1000);
      }
    } catch (err) {
      setIsError(true);
      setMessage("Request failed");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-3">
      <div className="w-56">
        <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">New product SKU</label>
        <input
          type="text"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          required
          placeholder="e.g. DOG BB 200 ML"
          className="mt-1 w-full rounded-md border border-slate-950/15 px-3 py-2 text-sm text-ink focus:border-steel-500 focus:outline-none focus:ring-1 focus:ring-steel-500"
        />
      </div>
      <button type="submit" disabled={loading} className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-900 disabled:opacity-50">
        {loading ? "Adding…" : "Add product"}
      </button>
      {message && <p className={`text-sm ${isError ? "text-amber-600" : "text-sage-600"}`}>{message}</p>}
    </form>
  );
}