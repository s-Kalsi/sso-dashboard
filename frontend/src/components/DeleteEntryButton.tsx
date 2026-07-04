"use client";

import { useState } from "react";

export default function DeleteEntryButton({
  accessToken,
  clientId,
  entryId,
  kind,
}: {
  accessToken: string;
  clientId: string;
  entryId: string;
  kind: "daily-data" | "products";
}) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this entry? This can't be undone.")) return;
    setLoading(true);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/clients/${clientId}/${kind}/${entryId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (res.ok) {
        window.location.reload();
      } else {
        alert("Failed to delete");
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      alert("Request failed");
      setLoading(false);
    }
  }

  return (
    <button onClick={handleDelete} disabled={loading} className="text-xs font-medium text-amber-600 hover:text-amber-700 disabled:opacity-50">
      {loading ? "…" : "Delete"}
    </button>
  );
}