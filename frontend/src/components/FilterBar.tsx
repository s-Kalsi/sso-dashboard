"use client";

import { useState, useRef, useEffect } from "react";

export default function FilterBar({
  availableSkus,
  initialFrom,
  initialTo,
  initialSkus,
}: {
  availableSkus: string[];
  initialFrom: string;
  initialTo: string;
  initialSkus: string[];
}) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [selectedSkus, setSelectedSkus] = useState<string[]>(initialSkus);
  const [filterError, setFilterError] = useState("");
  const [skuMenuOpen, setSkuMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSkuMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleSku(sku: string) {
    setSelectedSkus((prev) =>
      prev.includes(sku) ? prev.filter((s) => s !== sku) : [...prev, sku]
    );
  }

  function applyFilters() {
    
    setFilterError("");
    if (from && to && from > to) {
      setFilterError("'From' date cannot be after 'To' date.");
      return;
    }
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (selectedSkus.length > 0) params.set("skus", selectedSkus.join(","));
    window.location.search = params.toString();
  }

  function clearFilters() {
    setFrom("");
    setTo("");
    setSelectedSkus([]);
    window.location.search = "";
  }

  const hasActiveFilters = from || to || selectedSkus.length > 0;

  return (
    <div className="mb-6 rounded-xl border border-slate-950/8 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">
            From
          </label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-1 rounded-md border border-slate-950/15 px-3 py-1.5 text-sm text-ink focus:border-steel-500 focus:outline-none focus:ring-1 focus:ring-steel-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">
            To
          </label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="mt-1 rounded-md border border-slate-950/15 px-3 py-1.5 text-sm text-ink focus:border-steel-500 focus:outline-none focus:ring-1 focus:ring-steel-500"
          />
        </div>

        <div className="relative" ref={menuRef}>
          <label className="block text-xs font-medium uppercase tracking-wide text-ink/50">
            Products
          </label>
          <button
            type="button"
            onClick={() => setSkuMenuOpen((o) => !o)}
            className="mt-1 min-w-[180px] rounded-md border border-slate-950/15 px-3 py-1.5 text-left text-sm text-ink focus:border-steel-500 focus:outline-none focus:ring-1 focus:ring-steel-500"
          >
            {selectedSkus.length === 0
              ? "All products"
              : `${selectedSkus.length} selected`}
          </button>

          {skuMenuOpen && (
            <div className="absolute z-10 mt-1 max-h-64 w-64 overflow-y-auto rounded-md border border-slate-950/10 bg-white py-1 shadow-lg">
              {availableSkus.map((sku) => (
                <label
                  key={sku}
                  className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm hover:bg-slate-950/[0.03]"
                >
                  <input
                    type="checkbox"
                    checked={selectedSkus.includes(sku)}
                    onChange={() => toggleSku(sku)}
                    className="rounded border-slate-950/30 text-steel-500 focus:ring-steel-500"
                  />
                  <span className="text-ink">{sku}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={applyFilters}
          className="rounded-md bg-slate-950 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-slate-900">
          Apply
        </button>
        {filterError && (
          <p className="w-full text-xs font-medium text-amber-600">{filterError}</p>
        )}

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-ink/60 transition hover:text-ink"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}