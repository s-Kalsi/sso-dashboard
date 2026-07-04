"use client";

import { useState } from "react";

export default function DeleteClientButton({
  accessToken,
  clientId,
  clientName,
}: {
  accessToken: string;
  clientId: string;
  clientName: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const canDelete = confirmText.trim() === clientName.trim();

  async function handleDelete() {
    if (!canDelete) return;
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/clients/${clientId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const data = await res.json();

      if (!res.ok) {
        setIsError(true);
        setMessage(data.error || "Failed to delete client");
        setLoading(false);
      } else {
        setMessage(data.message);
        setTimeout(() => {
          window.location.href = "/admin";
        }, 1800);
      }
    } catch (err) {
      setIsError(true);
      setMessage("Request failed");
      setLoading(false);
      console.error(err);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border border-amber-500/30 px-3 py-1.5 text-sm font-medium text-amber-600 transition hover:border-amber-500/50 hover:bg-amber-50"
      >
        Delete client
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-700">
        This permanently deletes {clientName}&apos;s database, Auth0 organization, and all records. This cannot be undone.
      </p>
      <p className="mt-2 text-xs text-amber-700/80">
        Type <span className="font-mono font-semibold">{clientName}</span> below to confirm.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder={clientName}
          className="rounded-md border border-amber-500/40 px-3 py-1.5 text-sm focus:border-amber-600 focus:outline-none focus:ring-1 focus:ring-amber-600"
        />
        <button
          onClick={handleDelete}
          disabled={!canDelete || loading}
          className="rounded-md bg-amber-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "Deleting…" : "Permanently delete"}
        </button>
        <button
          onClick={() => { setOpen(false); setConfirmText(""); setMessage(""); }}
          className="text-sm font-medium text-ink/50 hover:text-ink"
        >
          Cancel
        </button>
      </div>
      {message && (
        <p className={`mt-3 text-sm ${isError ? "text-amber-700" : "text-sage-700"}`}>{message}</p>
      )}
    </div>
  );
}