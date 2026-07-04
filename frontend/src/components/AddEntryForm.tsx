"use client";

import { useState } from "react";

export default function AddEntryForm({
  accessToken,
  clientId,
  availableSkus,
}: {
  accessToken: string;
  clientId: string;
  availableSkus: string[];
}) {
  const [date, setDate] = useState("");
  const [sku, setSku] = useState("");
  const [opening, setOpening] = useState("0");
  const [production, setProduction] = useState("0");
  const [dispatch, setDispatch] = useState("0");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setIsError(false);

    const openingNum = parseInt(opening) || 0;
    const productionNum = parseInt(production) || 0;
    const dispatchNum = parseInt(dispatch) || 0;
    const closing = openingNum + productionNum - dispatchNum;
    const dispatchPercent = productionNum > 0 ? dispatchNum / productionNum : 0;

    if (openingNum < 0 || productionNum < 0 || dispatchNum < 0) {
      setIsError(true);
      setMessage("Opening stock, production, and dispatch quantities cannot be less than zero.");
      setLoading(false);
      return;
    }

    if (dispatchNum > productionNum + openingNum) {
      setIsError(true);
      setMessage(`Dispatch (${dispatchNum}) cannot exceed total available stock (opening ${openingNum} + production ${productionNum} = ${openingNum + productionNum}).`);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/clients/${clientId}/daily-data`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({
          date,
          product_sku: sku,
          opening_stock: openingNum,
          production_qty: productionNum,
          dispatch_qty: dispatchNum,
          closing_stock: closing,
          balance_after_dispatch: closing,
          dispatch_percent: dispatchPercent,
          remarks,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setIsError(true);
        setMessage(data.error || "Failed to add entry");
      } else {
        setMessage("Entry added");
        setDate("");
        setSku("");
        setOpening("0");
        setProduction("0");
        setDispatch("0");
        setRemarks("");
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

  const inputClass = "rounded-md border border-slate-950/15 px-3 py-2 text-sm text-ink focus:border-steel-500 focus:outline-none focus:ring-1 focus:ring-steel-500";

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div className="w-36">
        <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">Date</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className={`mt-1 w-full ${inputClass}`} />
      </div>

      <div className="w-48">
        <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">Product</label>
        <select value={sku} onChange={(e) => setSku(e.target.value)} required className={`mt-1 w-full ${inputClass}`}>
          <option value="">Select…</option>
          {availableSkus.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="w-28">
        <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">Opening</label>
        <input type="number" min="0" value={opening} onChange={(e) => setOpening(e.target.value)} className={`mt-1 w-full font-mono ${inputClass}`} />
      </div>

      <div className="w-28">
        <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">Production</label>
        <input type="number" min="0" value={production} onChange={(e) => setProduction(e.target.value)} className={`mt-1 w-full font-mono ${inputClass}`} />
      </div>

      <div className="w-28">
        <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">Dispatch</label>
        <input type="number" min="0" value={dispatch} onChange={(e) => setDispatch(e.target.value)} className={`mt-1 w-full font-mono ${inputClass}`} />
      </div>

      <div className="w-40">
        <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">Remarks</label>
        <input type="text" value={remarks} onChange={(e) => setRemarks(e.target.value)} className={`mt-1 w-full ${inputClass}`} />
      </div>

      <button type="submit" disabled={loading} className="rounded-md bg-steel-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-steel-600 disabled:opacity-50">
        {loading ? "Saving…" : "Add"}
      </button>

      {message && <p className={`w-full text-sm ${isError ? "text-amber-600" : "text-sage-600"}`}>{message}</p>}
    </form>
  );
}