"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import {
  financeExpenseApi,
  type BranchPayout,
  type FranchisePayoutBreakdown,
} from "@/lib/api/finance-expense.api";
import { branchesApi, type Branch } from "@/lib/api/master-data/branches.api";
import { formatRupee } from "@/features/menu/utils/menu-pricing";
import {
  FinanceCenteredLoader,
  FinanceEmptyRow,
  FinanceFieldLabel,
  FinanceFormDialog,
  FinanceSectionCard,
  FinanceStatCard,
  FinanceTableBody,
  FinanceTableHead,
  FinanceTableTh,
} from "@/features/finance/components/finance-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Wallet } from "lucide-react";
import { toast } from "sonner";

function monthRange() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    from: from.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

function statusBadge(status: string) {
  if (status === "PAID") return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Paid</Badge>;
  if (status === "PENDING") return <Badge variant="outline" className="border-amber-300 text-amber-800">Pending</Badge>;
  if (status === "CANCELLED") return <Badge variant="secondary">Cancelled</Badge>;
  return <Badge variant="outline">{status}</Badge>;
}

export default function FinancePayoutsPage() {
  const initial = monthRange();
  const [items, setItems] = useState<BranchPayout[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [branchId, setBranchId] = useState("");
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [deductions, setDeductions] = useState("0");
  const [preview, setPreview] = useState<FranchisePayoutBreakdown | null>(null);
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [payDialog, setPayDialog] = useState<BranchPayout | null>(null);
  const [paymentRef, setPaymentRef] = useState("");

  const franchiseBranches = branches.filter(
    (b) => b.ownershipModel === "FOFO" || b.ownershipModel === "FOCO",
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [payoutRes, branchRes] = await Promise.all([
        financeExpenseApi.hq.listPayouts({ limit: 50 }),
        branchesApi.list({ limit: 200, isActive: true }),
      ]);
      setItems(payoutRes.data.data.items);
      setBranches(branchRes.data.data.items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runPreview = async () => {
    if (!branchId) return;
    setBusy(true);
    try {
      const res = await financeExpenseApi.hq.previewPayout({ from, to, branchId });
      setPreview(res.data.data);
    } catch {
      toast.error("Preview failed — ensure branch has an active franchise agreement");
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };

  const createPayout = async () => {
    if (!branchId) return;
    setBusy(true);
    try {
      await financeExpenseApi.hq.createPayout({
        branchId,
        periodStart: from,
        periodEnd: to,
        deductions: Number(deductions) || 0,
      });
      toast.success("Payout created");
      setPreview(null);
      await load();
    } catch {
      toast.error("Could not create payout");
    } finally {
      setBusy(false);
    }
  };

  const resetCreateDialog = () => {
    setPreview(null);
    setBranchId("");
    setDeductions("0");
    const initial = monthRange();
    setFrom(initial.from);
    setTo(initial.to);
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Franchise payouts"
        subtitle="Settle FOFO / FOCO branches using franchise terms and order P&L"
        actions={
          <Button
            className="gap-2"
            onClick={() => {
              resetCreateDialog();
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create payout
          </Button>
        }
      />

      <div className="p-6 space-y-6">
        <FinanceFormDialog
          open={createOpen}
          onOpenChange={(open) => {
            setCreateOpen(open);
            if (!open) setPreview(null);
          }}
          title="Create franchise payout"
          description="Preview settlement from order revenue and branch expenses, then record a pending payout"
          contentClassName="sm:max-w-2xl"
          footer={
            <>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={busy || !branchId || !preview}
                className="gap-2"
                onClick={async () => {
                  await createPayout();
                  setCreateOpen(false);
                }}
              >
                <Wallet className="h-4 w-4" />
                Confirm payout
              </Button>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <FinanceFieldLabel>Branch</FinanceFieldLabel>
              <Select
                value={branchId || "__none__"}
                onValueChange={(v) => {
                  setBranchId(v === "__none__" ? "" : v);
                  setPreview(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select FOFO / FOCO branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Select branch…</SelectItem>
                  {franchiseBranches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} ({b.code}) — {b.ownershipModel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <motionDate label="From" value={from} onChange={setFrom} />
            <motionDate label="To" value={to} onChange={setTo} />
            <ValidationField
              label="Extra adjustment (₹)"
              value={deductions}
              onChange={setDeductions}
            />
            <div className="flex items-end sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy || !branchId}
                onClick={runPreview}
              >
                {busy ? "Loading…" : "Preview calculation"}
              </Button>
            </div>
          </div>

          {preview && (
            <div className="space-y-4 rounded-lg border border-gray-100 bg-gray-50/80 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FinanceStatCard
                  label="Order revenue"
                  value={formatRupee(preview.revenue)}
                  sub={`${preview.orderCount} orders · ${preview.model}`}
                />
                <FinanceStatCard
                  label="Branch expenses"
                  value={formatRupee(preview.branchExpenses)}
                />
                <FinanceStatCard
                  label="Partner share"
                  value={formatRupee(preview.partnerShareAmount)}
                  highlight="positive"
                />
                <FinanceStatCard
                  label="Partner payout"
                  value={formatRupee(preview.partnerPayout - (Number(deductions) || 0))}
                  sub={
                    (Number(deductions) || 0) > 0
                      ? `After adj. ${formatRupee(Number(deductions))}`
                      : `Company retain ${formatRupee(preview.companyShareAmount)}`
                  }
                />
              </div>
              <ul className="space-y-1 text-sm text-gray-600">
                {preview.royaltyAmount > 0 && (
                  <li>− Royalty {formatRupee(preview.royaltyAmount)}</li>
                )}
                {preview.technologyFeeAmount > 0 && (
                  <li>− Technology {formatRupee(preview.technologyFeeAmount)}</li>
                )}
                {preview.marketingAmount > 0 && (
                  <li>Marketing {formatRupee(preview.marketingAmount)}</li>
                )}
                <li className="pt-1 font-medium text-gray-900">
                  Splittable net {formatRupee(preview.splittableNet)}
                </li>
              </ul>
            </div>
          )}
        </FinanceFormDialog>

        <FinanceFormDialog
          open={payDialog !== null}
          onOpenChange={(open) => {
            if (!open) {
              setPayDialog(null);
              setPaymentRef("");
            }
          }}
          title="Mark payout as paid"
          description={
            payDialog
              ? `${payDialog.branch?.name} · ${formatRupee(payDialog.netAmount)}`
              : undefined
          }
          footer={
            <>
              <Button type="button" variant="outline" onClick={() => setPayDialog(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={async () => {
                  if (!payDialog) return;
                  setBusy(true);
                  try {
                    await financeExpenseApi.hq.markPayoutPaid(payDialog.id, {
                      paymentRef: paymentRef || undefined,
                    });
                    setPayDialog(null);
                    setPaymentRef("");
                    await load();
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Confirm paid
              </Button>
            </>
          }
        >
          <div className="space-y-1.5">
            <FinanceFieldLabel>Payment reference (UTR / NEFT)</FinanceFieldLabel>
            <Input
              placeholder="Optional reference for audit trail"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
            />
          </div>
        </FinanceFormDialog>

        <FinanceSectionCard
          title="Payout history"
          description="Pending settlements appear until marked paid with a payment reference"
        >
          {loading ? (
            <FinanceCenteredLoader />
          ) : (
            <div className="overflow-hidden rounded-lg border border-gray-100">
              <table className="min-w-full text-sm">
                <FinanceTableHead>
                  <tr>
                    <FinanceTableTh>Period</FinanceTableTh>
                    <FinanceTableTh>Branch</FinanceTableTh>
                    <FinanceTableTh>Net to partner</FinanceTableTh>
                    <FinanceTableTh>Status</FinanceTableTh>
                    <FinanceTableTh>Actions</FinanceTableTh>
                  </tr>
                </FinanceTableHead>
                <FinanceTableBody>
                  {items.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3 text-gray-600">
                        {new Date(p.periodStart).toLocaleDateString("en-IN")} –{" "}
                        {new Date(p.periodEnd).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-900">{p.branch?.name}</span>
                        <Badge variant="outline" className="ml-2 text-[10px]">
                          {p.branch?.ownershipModel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {formatRupee(p.netAmount)}
                      </td>
                      <td className="px-4 py-3">{statusBadge(p.status)}</td>
                      <td className="px-4 py-3">
                        {p.status === "PENDING" && (
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-emerald-700 hover:text-emerald-800"
                              onClick={() => {
                                setPayDialog(p);
                                setPaymentRef("");
                              }}
                            >
                              Mark paid
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-red-600 hover:text-red-700"
                              onClick={async () => {
                                await financeExpenseApi.hq.cancelPayout(p.id);
                                load();
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        )}
                        {p.status === "PAID" && p.paymentRef && (
                          <span className="text-xs text-gray-500">{p.paymentRef}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!items.length && (
                    <FinanceEmptyRow colSpan={5} message="No payouts yet." />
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

function motionDate({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <FinanceFieldLabel>{label}</FinanceFieldLabel>
      <Input type="date" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function ValidationField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="w-32 space-y-1.5">
      <FinanceFieldLabel>{label}</FinanceFieldLabel>
      <Input type="number" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}