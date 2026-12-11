"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { branchStockApi, type BranchStockRow, type StockMovementType } from "@/lib/api/branch-stock.api";
import { Loader2, PackagePlus } from "lucide-react";

export default function BranchStockPage() {
  const [rows, setRows] = useState<BranchStockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<BranchStockRow | null>(null);
  const [qty, setQty] = useState("");
  const [type, setType] = useState<StockMovementType>("PURCHASE");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await branchStockApi.branchStock();
      setRows(res.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (!dialog || !qty) return;
    setSaving(true);
    try {
      await branchStockApi.adjust({
        inventoryItemId: dialog.inventoryItemId,
        type,
        quantity: Number(qty),
        notes: notes || undefined,
      });
      setDialog(null);
      setQty("");
      setNotes("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Branch stock"
        subtitle="Record raw material and supply quantities — separate from menu availability"
      />
      <div className="p-6 space-y-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">On hand</th>
                  <th className="px-4 py-3">Reorder</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.inventoryItemId} className={r.lowStock ? "bg-amber-50/40" : undefined}>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{r.sku}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {r.name}
                      {r.lowStock && (
                        <span className="ml-2 text-[10px] font-bold uppercase text-amber-700">Low</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {r.quantityOnHand} {r.unit}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {r.reorderLevel} {r.unit}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        onClick={() => {
                          setDialog(r);
                          setType("PURCHASE");
                        }}
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        Adjust
                      </button>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                      No stock items yet — ask HQ to add master catalog under Inventory → Stock catalog.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {dialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-3">
              <p className="font-semibold text-gray-900">Adjust — {dialog.name}</p>
              <select
                className="w-full rounded-lg border px-3 py-2 text-sm"
                value={type}
                onChange={(e) => setType(e.target.value as StockMovementType)}
              >
                <option value="PURCHASE">Purchase / goods in</option>
                <option value="USAGE">Usage</option>
                <option value="WASTAGE">Wastage</option>
                <option value="ADJUSTMENT">Adjustment (+/-)</option>
              </select>
              <input
                type="number"
                className="w-full rounded-lg border px-3 py-2 text-sm"
                placeholder={`Quantity (${dialog.unit})`}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
              <input
                className="w-full rounded-lg border px-3 py-2 text-sm"
                placeholder="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="rounded-lg border px-3 py-1.5 text-sm" onClick={() => setDialog(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white"
                  onClick={submit}
                >
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}