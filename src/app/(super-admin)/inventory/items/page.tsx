"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { branchStockApi, type InventoryItem } from "@/lib/api/branch-stock.api";
import { financeExpenseApi } from "@/lib/api/finance-expense.api";
import { Loader2, Plus } from "lucide-react";
import {
  FinanceCenteredLoader,
  FinanceEmptyRow,
  FinanceFieldLabel,
  FinanceFormDialog,
  FinanceSectionCard,
  FinanceTableBody,
  FinanceTableHead,
  FinanceTableTh,
} from "@/features/finance/components/finance-ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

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
          <Button onClick={() => setFormOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add item
          </Button>
        }
      />
      <FinanceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title="Add catalog item"
        description="Master SKU used for branch stock and inter-branch transfers"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={saving || !form.sku || !form.name} onClick={create}>
              {saving ? "Saving…" : "Save item"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <FinanceFieldLabel>SKU</FinanceFieldLabel>
            <Input
              placeholder="e.g. RM-FLOUR-01"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>Unit</FinanceFieldLabel>
            <Input
              placeholder="kg, L, pcs"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <FinanceFieldLabel>Name</FinanceFieldLabel>
            <Input
              placeholder="Display name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <FinanceFieldLabel>Reorder level</FinanceFieldLabel>
            <Input
              type="number"
              min={0}
              value={form.reorderLevel}
              onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
            />
          </div>
        </div>
      </FinanceFormDialog>
      <div className="p-6 space-y-4">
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

        <FinanceSectionCard
          title="Inter-branch stock transfers"
          description="Complete or cancel requests from branch managers"
        >
          {transfersLoading ? (
            <FinanceCenteredLoader />
          ) : (
            <div className="overflow-hidden rounded-lg border border-gray-100">
              <table className="min-w-full text-sm">
                <FinanceTableHead>
                  <tr>
                    <FinanceTableTh>Item</FinanceTableTh>
                    <FinanceTableTh>From → To</FinanceTableTh>
                    <FinanceTableTh>Qty</FinanceTableTh>
                    <FinanceTableTh>Status</FinanceTableTh>
                    <FinanceTableTh>Actions</FinanceTableTh>
                  </tr>
                </FinanceTableHead>
                <FinanceTableBody>
                  {transfers.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3">
                        {t.inventoryItem?.name}{" "}
                        <span className="text-xs text-gray-400">{t.inventoryItem?.sku}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {t.fromBranch?.name ?? "—"} → {t.toBranch?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{t.quantity}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">{t.status}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {t.status === "PENDING" && (
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-emerald-700"
                              onClick={async () => {
                                await financeExpenseApi.hq.completeTransfer(t.id);
                                loadTransfers();
                              }}
                            >
                              Complete
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-red-600"
                              onClick={async () => {
                                await financeExpenseApi.hq.cancelTransfer(t.id);
                                loadTransfers();
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!transfers.length && (
                    <FinanceEmptyRow colSpan={5} message="No transfer requests." />
                  )}
                </FinanceTableBody>
              </table>
            </div>
          )}
        </FinanceSectionCard>
      </div>
    </div>
  );
}