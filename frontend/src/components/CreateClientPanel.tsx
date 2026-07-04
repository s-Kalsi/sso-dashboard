"use client";

import { useState } from "react";
import CreateClientForm from "../app/admin/CreateClientForm";

export default function CreateClientPanel({ accessToken }: { accessToken: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-6">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-900"
      >
        <span className={`transition-transform ${open ? "rotate-45" : ""}`}>+</span>
        {open ? "Close" : "Create new client"}
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-slate-950/8 bg-white p-5 shadow-sm">
          <CreateClientForm accessToken={accessToken} />
        </div>
      )}
    </div>
  );
}