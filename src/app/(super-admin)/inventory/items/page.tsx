"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { branchStockApi, type InventoryItem } from "@/lib/api/branch-stock.api";
import { financeExpenseApi } from "@/lib/api/finance-expense.api";
import { Loader2, Plus } from "lucide-react";

export default function InventoryItemsPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ sku: "", name: "", unit: "kg", reorderLevel: "0" });
  const [saving, setSaving] = useState(false);
  const [transfers, setTransfers] = useState<
    {
      id: string;
      status: string;
      quantity: number;
      fromBranch?: { name: string };
      toBranch?: { name: string };
      inventoryItem?: { name: string; sku: string };
    }[]
  >([]);
  const [transfersLoading, setTransfersLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await branchStockApi.listMasterItems();
      setItems(res.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTransfers = useCallback(async () => {
    setTransfersLoading(true);
    try {
      const res = await financeExpenseApi.hq.listTransfers();
      setTransfers(res.data.data as typeof transfers);
    } finally {
      setTransfersLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadTransfers();
  }, [load, loadTransfers]);

  const create = async () => {
    if (!form.sku || !form.name) return;
    setSaving(true);
    try {
      await branchStockApi.createMasterItem({
        sku: form.sku,
        name: form.name,
        unit: form.unit,
        reorderLevel: Number(form.reorderLevel) || 0,
      });
      setFormOpen(false);
      setForm({ sku: "", name: "", unit: "kg", reorderLevel: "0" });
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Stock catalog"
        subtitle="Master list of ingredients & supplies used across branches"
        actions={
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Add item
          </button>
        }
      />
      <div className="p-6 space-y-4">
        {formOpen && (
          <div className="rounded-xl border bg-white p-4 grid gap-3 sm:grid-cols-4">
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="SKU"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
            />
            <input
              className="rounded-lg border px-3 py-2 text-sm sm:col-span-2"
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Unit"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            />
            <input
              type="number"
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Reorder level"
              value={form.reorderLevel}
              onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
            />
            <div className="sm:col-span-3 flex justify-end gap-2">
              <button type="button" className="rounded-lg border px-3 py-1.5 text-sm" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white"
                onClick={create}
              >
                Save
              </button>
            </div>
          </div>
        )}
        {loading ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" />
        ) : (
          <div className="rounded-xl border bg-white overflow-hidden">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-[11px] font-bold uppercase text-gray-400">
                <tr>
                  <th className="px-4 py-3 text-left">SKU</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Unit</th>
                  <th className="px-4 py-3 text-left">Reorder</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((i) => (
                  <tr key={i.id}>
                    <td className="px-4 py-3 font-mono text-xs">{i.sku}</td>
                    <td className="px-4 py-3 font-medium">{i.name}</td>
                    <td className="px-4 py-3">{i.unit}</td>
                    <td className="px-4 py-3">{i.reorderLevel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="rounded-xl border bg-white overflow-hidden">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-semibold text-gray-900">Inter-branch stock transfers</h2>
            <p className="text-xs text-gray-500">Complete or cancel requests from branch managers.</p>
          </div>
          {transfersLoading ? (
            <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin text-gray-400" />
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-[11px] font-bold uppercase text-gray-400">
                <tr>
                  <th className="px-4 py-3 text-left">Item</th>
                  <th className="px-4 py-3 text-left">From → To</th>
                  <th className="px-4 py-3 text-left">Qty</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transfers.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3">
                      {t.inventoryItem?.name}{" "}
                      <span className="text-xs text-gray-400">{t.inventoryItem?.sku}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {t.fromBranch?.name ?? "—"} → {t.toBranch?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3">{t.quantity}</td>
                    <td className="px-4 py-3 font-medium">{t.status}</td>
                    <td className="px-4 py-3 space-x-2">
                      {t.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            className="text-xs font-semibold text-emerald-700"
                            onClick={async () => {
                              await financeExpenseApi.hq.completeTransfer(t.id);
                              loadTransfers();
                            }}
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            className="text-xs font-semibold text-red-600"
                            onClick={async () => {
                              await financeExpenseApi.hq.cancelTransfer(t.id);
                              loadTransfers();
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {!transfers.length && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      No transfer requests.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}