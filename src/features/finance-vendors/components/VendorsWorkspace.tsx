"use client";

import { useCallback, useEffect, useState } from "react";
import { vendorsApi, type Vendor, type CreateVendorDTO } from "@/lib/api/vendors.api";
import { branchesApi, type Branch } from "@/lib/api/master-data/branches.api";
import type { ExpenseScope } from "@/lib/api/finance-expense.api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FinanceFieldLabel } from "@/features/finance/components/finance-ui";
import { Handshake, Loader2, Plus, Search, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const ITEMS_PER_PAGE = 20;

type Mode = "hq" | "branch";

const emptyForm = (mode: Mode): CreateVendorDTO => ({
  name: "",
  code: "",
  scope: mode === "hq" ? "COMPANY" : "BRANCH",
  branchId: "",
  contactName: "",
  phone: "",
  email: "",
  gstin: "",
  address: "",
  notes: "",
});

export function VendorsWorkspace({ mode }: { mode: Mode }) {
  const api = mode === "hq" ? vendorsApi.hq : vendorsApi.branch;
  const [items, setItems] = useState<Vendor[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState<ExpenseScope | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [form, setForm] = useState<CreateVendorDTO>(emptyForm(mode));
  const [saving, setSaving] = useState(false);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { page, limit: ITEMS_PER_PAGE };
      if (search) params.search = search;
      if (mode === "hq" && scopeFilter) params.scope = scopeFilter;
      const res = await api.list(params);
      setItems(res.data.data.items);
      setTotal(res.data.data.total);
    } catch {
      setError("Failed to load vendors");
    } finally {
      setLoading(false);
    }
  }, [api, mode, page, scopeFilter, search]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  useEffect(() => {
    if (mode !== "hq") return;
    branchesApi
      .list({ limit: 200, isActive: true })
      .then((res) => setBranches(res.data.data.items))
      .catch(() => setBranches([]));
  }, [mode]);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(mode));
    setDialogOpen(true);
  };

  const openEdit = (vendor: Vendor) => {
    setEditing(vendor);
    setForm({
      name: vendor.name,
      code: vendor.code || "",
      scope: vendor.scope,
      branchId: vendor.branchId || "",
      contactName: vendor.contactName || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      gstin: vendor.gstin || "",
      address: vendor.address || "",
      notes: vendor.notes || "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        code: form.code || undefined,
        branchId:
          mode === "hq" && form.scope === "BRANCH" ? form.branchId || undefined : undefined,
      };
      if (editing) {
        await api.update(editing.id, payload);
        toast.success("Vendor updated");
      } else if (mode === "hq") {
        await vendorsApi.hq.create(payload);
        toast.success("Vendor created");
      } else {
        await vendorsApi.branch.create(payload);
        toast.success("Vendor created");
      }
      setDialogOpen(false);
      fetchVendors();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Save failed";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (vendor: Vendor) => {
    try {
      await api.archive(vendor.id);
      toast.success("Vendor archived");
      fetchVendors();
    } catch {
      toast.error("Could not archive vendor");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Add vendor
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                className="pl-10"
                placeholder="Search name, GSTIN, email…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            {mode === "hq" && (
              <Select
                modal={false}
                value={scopeFilter || "__all__"}
                onValueChange={(v) => {
                  setScopeFilter(v === "__all__" ? "" : (v as ExpenseScope));
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Scope" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All scopes</SelectItem>
                  <SelectItem value="COMPANY">Company (HQ)</SelectItem>
                  <SelectItem value="BRANCH">Branch</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-12 text-gray-500">
              <AlertCircle className="h-8 w-8 mb-2" />
              <p>{error}</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={fetchVendors}>
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-gray-500">
              <Handshake className="h-8 w-8 mb-2" />
              <p>No vendors yet</p>
            </div>
          ) : (
            <>
              <VendorTable items={items} mode={mode} onEdit={openEdit} onArchive={handleArchive} />
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <p className="text-sm text-gray-500">
                    Page {page} of {totalPages} ({total} vendors)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit vendor" : "Add vendor"}</DialogTitle>
            <DialogDescription>
              Linked expenses keep the vendor name snapshot on each record.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 space-y-1.5">
              <FinanceFieldLabel>Name</FinanceFieldLabel>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Supplier / service provider"
              />
            </div>
            <div className="space-y-1.5">
              <FinanceFieldLabel>Code</FinanceFieldLabel>
              <Input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="Optional"
              />
            </div>
            {mode === "hq" && (
              <div className="space-y-1.5">
                <FinanceFieldLabel>Scope</FinanceFieldLabel>
                <Select
                  modal={false}
                  value={form.scope}
                  onValueChange={(v) =>
                    setForm({ ...form, scope: v as ExpenseScope, branchId: "" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="COMPANY">Company (HQ)</SelectItem>
                    <SelectItem value="BRANCH">Specific branch</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {mode === "hq" && form.scope === "BRANCH" && (
              <div className="sm:col-span-2 space-y-1.5">
                <FinanceFieldLabel>Branch</FinanceFieldLabel>
                <Select
                  modal={false}
                  value={form.branchId || "__none__"}
                  onValueChange={(v) =>
                    setForm({ ...form, branchId: v === "__none__" ? "" : v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Select branch…</SelectItem>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <FinanceFieldLabel>Contact</FinanceFieldLabel>
              <Input
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <FinanceFieldLabel>Phone</FinanceFieldLabel>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <FinanceFieldLabel>Email</FinanceFieldLabel>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <FinanceFieldLabel>GSTIN</FinanceFieldLabel>
              <Input
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <FinanceFieldLabel>Address</FinanceFieldLabel>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={
                saving ||
                !form.name ||
                (mode === "hq" && form.scope === "BRANCH" && !form.branchId)
              }
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VendorTable({
  items,
  mode,
  onEdit,
  onArchive,
}: {
  items: Vendor[];
  mode: Mode;
  onEdit: (v: Vendor) => void;
  onArchive: (v: Vendor) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="pb-3 pr-4">Name</th>
            <th className="pb-3 pr-4">Scope</th>
            {mode === "hq" && <th className="pb-3 pr-4">Branch</th>}
            <th className="pb-3 pr-4">GSTIN</th>
            <th className="pb-3 pr-4">Expenses</th>
            <th className="pb-3 pr-4">Status</th>
            <th className="pb-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((v) => (
            <tr key={v.id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="py-3 pr-4">
                <p className="font-medium text-gray-900">{v.name}</p>
                {v.code && <p className="text-xs text-gray-400">{v.code}</p>}
              </td>
              <td className="py-3 pr-4">
                <Badge variant="outline">{v.scope}</Badge>
              </td>
              {mode === "hq" && (
                <td className="py-3 pr-4 text-gray-600">
                  {v.branch ? `${v.branch.name}` : "—"}
                </td>
              )}
              <td className="py-3 pr-4 text-gray-600">{v.gstin || "—"}</td>
              <td className="py-3 pr-4 tabular-nums">{v.expenseCount ?? 0}</td>
              <td className="py-3 pr-4">
                <Badge variant={v.isActive ? "success" : "secondary"}>
                  {v.isActive ? "Active" : "Archived"}
                </Badge>
              </td>
              <td className="py-3 text-right space-x-2">
                <Button variant="ghost" size="sm" onClick={() => onEdit(v)}>
                  Edit
                </Button>
                {v.isActive && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600"
                    onClick={() => onArchive(v)}
                  >
                    Archive
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}