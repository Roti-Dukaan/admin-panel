"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { branchStockApi, type BranchStockRow, type StockMovementType } from "@/lib/api/branch-stock.api";
import { ArrowRightLeft, PackagePlus } from "lucide-react";
import {
  FinanceCenteredLoader,
  FinanceFieldLabel,
  FinanceInfoBanner,
  FinanceFormDialog,
  FinanceSectionCard,
} from "@/features/finance/components/finance-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function BranchStockPage() {
  const [rows, setRows] = useState<BranchStockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<BranchStockRow | null>(null);
  const [qty, setQty] = useState("");
  const [type, setType] = useState<StockMovementType>("PURCHASE");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [alerts, setAlerts] = useState<
    { id: string; inventoryItem: { name: string; sku: string }; quantityOnHand: number; reorderLevel: number }[]
  >([]);
  const [transfers, setTransfers] = useState<
    { id: string; status: string; quantity: number; toBranch?: { name: string }; inventoryItem?: { name: string } }[]
  >([]);
  const [transferTo, setTransferTo] = useState("");
  const [transferItem, setTransferItem] = useState("");
  const [transferQty, setTransferQty] = useState("");
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferSaving, setTransferSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [stock, alertRes, transferRes] = await Promise.all([
        branchStockApi.branchStock(),
        branchStockApi.lowStockAlerts(),
        branchStockApi.listTransfers(),
      ]);
      setRows(stock.data.data);
      setAlerts(alertRes.data.data as typeof alerts);
      setTransfers(transferRes.data.data as typeof transfers);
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
        {alerts.length > 0 && (
          <FinanceInfoBanner>
            <p className="font-semibold text-amber-900 mb-2">Low stock alerts</p>
            <ul className="space-y-2">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 text-amber-900">
                  <span>
                    {a.inventoryItem.name} ({a.inventoryItem.sku}) — {a.quantityOnHand} on hand
                    (reorder {a.reorderLevel})
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-amber-900"
                    onClick={async () => {
                      await branchStockApi.acknowledgeAlert(a.id);
                      load();
                    }}
                  >
                    Dismiss
                  </Button>
                </li>
              ))}
            </ul>
          </FinanceInfoBanner>
        )}

        <FinanceSectionCard
          title="Inter-branch transfer"
          description="HQ completes requests from Inventory → Stock catalog"
          actions={
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setTransferOpen(true)}
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Request transfer
            </Button>
          }
        >
          {transfers.filter((t) => t.status === "PENDING").length > 0 ? (
            <p className="text-sm text-gray-600">
              {transfers.filter((t) => t.status === "PENDING").length} pending transfer request(s)
              awaiting HQ approval.
            </p>
          ) : (
            <p className="text-sm text-gray-500">No pending transfer requests.</p>
          )}
        </FinanceSectionCard>

        <FinanceFormDialog
          open={transferOpen}
          onOpenChange={setTransferOpen}
          title="Request inter-branch transfer"
          description="Send stock to another branch — HQ will complete the movement from Stock catalog"
          footer={
            <>
              <Button type="button" variant="outline" onClick={() => setTransferOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  transferSaving || !transferTo || !transferItem || !transferQty
                }
                onClick={async () => {
                  if (!transferTo || !transferItem || !transferQty) return;
                  setTransferSaving(true);
                  try {
                    await branchStockApi.createTransfer({
                      toBranchId: transferTo,
                      inventoryItemId: transferItem,
                      quantity: Number(transferQty),
                    });
                    setTransferTo("");
                    setTransferItem("");
                    setTransferQty("");
                    setTransferOpen(false);
                    await load();
                  } finally {
                    setTransferSaving(false);
                  }
                }}
              >
                {transferSaving ? "Submitting…" : "Submit request"}
              </Button>
            </>
          }
        >
          <div className="space-y-1.5">
            <FinanceFieldLabel>Destination branch ID</FinanceFieldLabel>
            <Input
              placeholder="Paste branch UUID from HQ"
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>Item</FinanceFieldLabel>
            <Select
              value={transferItem || "__none__"}
              onValueChange={(v) => setTransferItem(v === "__none__" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select item" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Select…</SelectItem>
                {rows.map((r) => (
                  <SelectItem key={r.inventoryItemId} value={r.inventoryItemId}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>Quantity</FinanceFieldLabel>
            <Input
              type="number"
              min={0}
              value={transferQty}
              onChange={(e) => setTransferQty(e.target.value)}
            />
          </div>
        </FinanceFormDialog>

        {loading ? (
          <FinanceCenteredLoader />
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
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1"
                        onClick={() => {
                          setDialog(r);
                          setType("PURCHASE");
                        }}
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        Adjust
                      </Button>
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

        <Dialog open={!!dialog} onOpenChange={(open) => !open && setDialog(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adjust stock — {dialog?.name}</DialogTitle>
            </DialogHeader>
            <Select value={type} onValueChange={(v) => setType(v as StockMovementType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PURCHASE">Purchase / goods in</SelectItem>
                <SelectItem value="USAGE">Usage</SelectItem>
                <SelectItem value="WASTAGE">Wastage</SelectItem>
                <SelectItem value="ADJUSTMENT">Adjustment (+/-)</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="number"
              placeholder={`Quantity (${dialog?.unit ?? ""})`}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <Input placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button disabled={saving} onClick={submit}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}