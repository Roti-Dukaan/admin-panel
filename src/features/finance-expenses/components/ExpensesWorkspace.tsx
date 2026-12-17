"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus } from "lucide-react";
import { vendorsApi } from "@/lib/api/vendors.api";
import {
  financeExpenseApi,
  type Expense,
  type ExpenseCategory,
  type ExpenseScope,
  type ExpenseStatus,
} from "@/lib/api/finance-expense.api";
import { formatRupee } from "@/features/menu/utils/menu-pricing";
import { toast } from "sonner";
import { apiErrorMessage } from "@/lib/api/error-message";
import { BRANCH_OWNERSHIP, type BranchOwnershipModel } from "@/lib/constants/branch-ownership";
import {
  FinanceFieldLabel,
  FinanceFormDialog,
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

type Mode = "hq" | "branch";

const STATUS_COLORS: Record<ExpenseStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  SUBMITTED: "bg-amber-50 text-amber-800",
  APPROVED: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-red-50 text-red-700",
  PAID: "bg-blue-50 text-blue-700",
};

const emptyForm = () => ({
  title: "",
  categoryId: "",
  amount: "",
  expenseDate: new Date().toISOString().slice(0, 10),
  vendorId: "",
  description: "",
});

type ExpenseVendorOption = {
  id: string;
  name: string;
  code: string | null;
  scope: ExpenseScope;
  gstin: string | null;
};

export function ExpensesWorkspace({ mode }: { mode: Mode }) {
  const [items, setItems] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [summary, setSummary] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [vendors, setVendors] = useState<ExpenseVendorOption[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, listRes] = await Promise.all([
        mode === "hq"
          ? financeExpenseApi.hq.categories("COMPANY")
          : financeExpenseApi.branch.categories(),
        mode === "hq"
          ? financeExpenseApi.hq.list({ limit: 50 })
          : financeExpenseApi.branch.list({ limit: 50 }),
      ]);
      setCategories(catRes.data.data);
      setItems(listRes.data.data.items);
      setSummary(listRes.data.data.summary.totalAmount);
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!formOpen) return;
    let cancelled = false;
    setVendorsLoading(true);
    const loadVendors = async () => {
      try {
        const res =
          mode === "hq"
            ? await vendorsApi.hq.active({ scope: "COMPANY" })
            : await vendorsApi.branch.active();
        if (!cancelled) setVendors(res.data.data);
      } catch {
        if (!cancelled) setVendors([]);
      } finally {
        if (!cancelled) setVendorsLoading(false);
      }
    };
    loadVendors();
    return () => {
      cancelled = true;
    };
  }, [formOpen, mode]);

  const handleCreate = async () => {
    if (!form.title || !form.categoryId || !form.amount) return;
    const category = categories.find((c) => c.id === form.categoryId);
    const expectedScope = mode === "hq" ? "COMPANY" : "BRANCH";
    if (category && category.scope !== expectedScope) {
      toast.error(
        mode === "hq"
          ? "Choose a company category (not a branch-only category)"
          : "Choose a branch category",
      );
      return;
    }
    setSaving(true);
    try {
      const body = {
        scope: (mode === "hq" ? "COMPANY" : "BRANCH") as ExpenseScope,
        categoryId: form.categoryId,
        title: form.title,
        amount: Number(form.amount),
        expenseDate: form.expenseDate,
        vendorId: form.vendorId || undefined,
        description: form.description || undefined,
        status: mode === "hq" ? "SUBMITTED" : undefined,
      };
      if (mode === "hq") await financeExpenseApi.hq.create(body);
      else await financeExpenseApi.branch.create(body);
      toast.success("Expense saved");
      setFormOpen(false);
      setForm(emptyForm());
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not save expense"));
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id: string, status: ExpenseStatus) => {
    try {
      await financeExpenseApi.hq.updateStatus(id, { status });
      toast.success(
        status === "SUBMITTED"
          ? "Submitted for approval"
          : status === "APPROVED"
            ? "Expense approved"
            : status === "PAID"
              ? "Marked paid"
              : "Status updated",
      );
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not update expense status"));
    }
  };

  const uploadReceipt = async (id: string, file: File) => {
    if (mode === "hq") await financeExpenseApi.hq.uploadReceipt(id, file);
    else await financeExpenseApi.branch.uploadReceipt(id, file);
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Period total</p>
          <p className="text-2xl font-bold text-gray-900">{formatRupee(summary)}</p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New expense
        </Button>
      </div>

      <FinanceFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setForm(emptyForm());
        }}
        title="Record expense"
        description={
          mode === "hq"
            ? "HQ company expense — branch submissions are listed below"
            : "Operating cost for your branch — HQ will review and approve"
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saving || !form.title || !form.categoryId || !form.amount}
              onClick={handleCreate}
            >
              {saving ? "Saving…" : "Save expense"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <FinanceFieldLabel>Title</FinanceFieldLabel>
            <Input
              placeholder="e.g. Gas cylinder refill"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>Category</FinanceFieldLabel>
            <Select
              value={form.categoryId || "__none__"}
              onValueChange={(v) =>
                setForm({ ...form, categoryId: v === "__none__" ? "" : v })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Select…</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>Amount (₹)</FinanceFieldLabel>
            <Input
              type="number"
              min={0}
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>Expense date</FinanceFieldLabel>
            <Input
              type="date"
              value={form.expenseDate}
              onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <FinanceFieldLabel>Vendor (optional)</FinanceFieldLabel>
              <Link
                href={mode === "hq" ? "/finance/vendors" : "/branch/vendors"}
                className="text-xs font-semibold text-orange-600 hover:underline"
              >
                Manage vendors
              </Link>
            </div>
            <Select
              modal={false}
              value={form.vendorId || "__none__"}
              onValueChange={(v) =>
                setForm({ ...form, vendorId: v === "__none__" ? "" : v })
              }
              disabled={vendorsLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder={vendorsLoading ? "Loading…" : "Select vendor"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None</SelectItem>
                {vendors.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                    {v.code ? ` (${v.code})` : ""}
                    {v.scope === "COMPANY" ? " · HQ" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </FinanceFormDialog>

      {mode === "hq" && (
        <p className="text-xs text-gray-500 rounded-lg border border-gray-100 bg-white px-3 py-2">
          <strong>FOFO</strong> ({BRANCH_OWNERSHIP.FOFO.fullName}): only Owner / Super Admin can approve or mark paid.
          COCO & FOCO: Finance / Admin can approve.
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-[11px] font-bold uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Title</th>
                {mode === "hq" && <th className="px-4 py-3">Branch</th>}
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Receipt</th>
                {mode === "hq" && <th className="px-4 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(e.expenseDate).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{e.title}</td>
                  {mode === "hq" && (
                    <td className="px-4 py-3 text-gray-600">
                      {e.branch ? (
                        <div>
                          <span>{e.branch.name}</span>
                          {e.branch.ownershipModel && (
                            <span
                              className="ml-1 text-[10px] font-bold uppercase text-gray-400"
                              title={
                                BRANCH_OWNERSHIP[e.branch.ownershipModel as BranchOwnershipModel]
                                  ?.fullName
                              }
                            >
                              {e.branch.ownershipModel}
                            </span>
                          )}
                        </div>
                      ) : (
                        "Company"
                      )}
                    </td>
                  )}
                  <td className="px-4 py-3 text-gray-600">{e.vendorName || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{e.category.name}</td>
                  <td className="px-4 py-3 font-semibold">{formatRupee(e.amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_COLORS[e.status]}`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {e.receiptUrl ? (
                      <a
                        href={e.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-orange-600"
                      >
                        View
                      </a>
                    ) : (
                      <label className="cursor-pointer text-xs font-semibold text-gray-600">
                        Upload
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(ev) => {
                            const f = ev.target.files?.[0];
                            if (f) uploadReceipt(e.id, f);
                          }}
                        />
                      </label>
                    )}
                  </td>
                  {mode === "hq" && (
                    <td className="px-4 py-3 space-x-1">
                      {(e.status === "DRAFT" || e.status === "REJECTED") && (
                        <>
                          <button
                            type="button"
                            className="text-xs font-semibold text-orange-700"
                            onClick={() => setStatus(e.id, "SUBMITTED")}
                          >
                            Submit
                          </button>
                          <button
                            type="button"
                            className="text-xs font-semibold text-emerald-700"
                            onClick={() => setStatus(e.id, "APPROVED")}
                          >
                            Approve
                          </button>
                        </>
                      )}
                      {e.status === "SUBMITTED" && (
                        <>
                          <button
                            type="button"
                            className="text-xs font-semibold text-emerald-700"
                            onClick={() => setStatus(e.id, "APPROVED")}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="text-xs font-semibold text-red-600"
                            onClick={() => setStatus(e.id, "REJECTED")}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {e.status === "APPROVED" && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-blue-700"
                          onClick={() => setStatus(e.id, "PAID")}
                        >
                          Mark paid
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={mode === "hq" ? 9 : 7} className="px-4 py-10 text-center text-gray-500">
                    No expenses yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}