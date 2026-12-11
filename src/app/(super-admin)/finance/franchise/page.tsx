"use client";

import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import {
  franchiseApi,
  type FranchiseModelTemplate,
} from "@/lib/api/franchise.api";
import { formatRupee } from "@/features/menu/utils/menu-pricing";
import { BRANCH_OWNERSHIP } from "@/lib/constants/branch-ownership";
import {
  FinanceCenteredLoader,
  FinanceFieldLabel,
  FinanceFormDialog,
  FinanceInfoBanner,
  FinanceSectionCard,
  FinanceTableHead,
  FinanceTableTh,
} from "@/features/finance/components/finance-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

type Tab = "FOFO" | "FOCO";

type InvestmentLineRow = FranchiseModelTemplate["investmentLines"][number] & {
  clientKey: string;
};

function toInvestmentRows(
  lines: FranchiseModelTemplate["investmentLines"],
): InvestmentLineRow[] {
  return lines.map((line, i) => ({
    ...line,
    clientKey: line.id ?? `line-${i}-${line.label.slice(0, 12)}`,
  }));
}

function newInvestmentRow(): InvestmentLineRow {
  return {
    clientKey: `new-${crypto.randomUUID()}`,
    label: "",
    amount: 0,
  };
}

export default function FranchiseManagePage() {
  const [tab, setTab] = useState<Tab>("FOFO");
  const [templates, setTemplates] = useState<FranchiseModelTemplate[]>([]);
  const [form, setForm] = useState<
    (FranchiseModelTemplate & { investmentLines: InvestmentLineRow[] }) | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addLineOpen, setAddLineOpen] = useState(false);
  const [lineDraft, setLineDraft] = useState({ label: "", amount: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await franchiseApi.listTemplates();
      setTemplates(res.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = templates.find((x) => x.model === tab);
    setForm(t ? { ...t, investmentLines: toInvestmentRows(t.investmentLines) } : null);
  }, [tab, templates]);

  const updateInvestmentLines = (lines: InvestmentLineRow[]) => {
    if (!form) return;
    setForm({ ...form, investmentLines: lines });
  };

  const moveInvestmentLine = (index: number, direction: -1 | 1) => {
    if (!form) return;
    const next = index + direction;
    if (next < 0 || next >= form.investmentLines.length) return;
    const lines = [...form.investmentLines];
    [lines[index], lines[next]] = [lines[next], lines[index]];
    updateInvestmentLines(lines);
  };

  const save = async () => {
    if (!form) return;
    const cleaned = form.investmentLines
      .map((l) => ({
        ...l,
        label: l.label.trim(),
        amount: Number(l.amount) || 0,
      }))
      .filter((l) => l.label.length > 0 || l.amount > 0);

    if (!cleaned.length) {
      toast.error("Add at least one investment line with a name and amount");
      return;
    }
    if (cleaned.some((l) => !l.label.length)) {
      toast.error("Every line needs a particular name");
      return;
    }

    setSaving(true);
    try {
      await franchiseApi.updateTemplate(form.model, {
        franchiseFee: Number(form.franchiseFee),
        securityDeposit: Number(form.securityDeposit),
        royaltyPercent: Number(form.royaltyPercent),
        technologyFeeMonthly: Number(form.technologyFeeMonthly),
        technologyFeeIncluded: form.technologyFeeIncluded,
        marketingRule: form.marketingRule,
        marketingPercent: Number(form.marketingPercent),
        partnerProfitSharePercent: Number(form.partnerProfitSharePercent),
        companyProfitSharePercent: Number(form.companyProfitSharePercent),
        agreementYears: Number(form.agreementYears),
        spaceMinSqFt: Number(form.spaceMinSqFt),
        spaceMaxSqFt: Number(form.spaceMaxSqFt),
        investmentLines: cleaned.map((l, i) => ({
          label: l.label,
          amount: l.amount,
          sortOrder: i * 10,
        })),
      });
      toast.success(`${form.model} template saved`);
      await load();
    } catch {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const totalInvestment =
    form?.investmentLines.reduce((s, l) => s + Number(l.amount), 0) ?? 0;

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Franchise models"
        subtitle="FOFO & FOCO — commercial terms and investment templates for agreements and payouts"
        actions={
          form ? (
            <Button onClick={save} disabled={saving || loading} className="gap-2">
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : `Save ${tab}`}
            </Button>
          ) : undefined
        }
      />

      <div className="p-6 space-y-6">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList className="h-11">
            {(["FOFO", "FOCO"] as Tab[]).map((m) => (
              <TabsTrigger key={m} value={m} className="gap-2 px-4">
                <Badge variant="outline" className="font-bold border-gray-300">
                  {m}
                </Badge>
                <span className="hidden sm:inline max-w-[220px] truncate text-gray-600">
                  {BRANCH_OWNERSHIP[m].fullName}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>

          {(["FOFO", "FOCO"] as Tab[]).map((m) => (
            <TabsContent key={m} value={m} className="mt-6 space-y-6">
              {loading && <FinanceCenteredLoader />}

              {form && form.model === m && !loading && (
                <>
                  <p className="text-sm text-gray-600">{BRANCH_OWNERSHIP[m].fullName}</p>

                  <FinanceSectionCard
                    title="Commercial terms"
                    description="Fees, royalties, and profit share applied in payout calculations"
                  >
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <FormField label="Franchise fee (₹)">
                        <Input
                          type="number"
                          value={form.franchiseFee}
                          onChange={(e) =>
                            setForm({ ...form, franchiseFee: +e.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Security deposit (₹)">
                        <Input
                          type="number"
                          value={form.securityDeposit}
                          onChange={(e) =>
                            setForm({ ...form, securityDeposit: +e.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Monthly royalty (%)">
                        <Input
                          type="number"
                          value={form.royaltyPercent}
                          onChange={(e) =>
                            setForm({ ...form, royaltyPercent: +e.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Technology fee (₹/month)">
                        <Input
                          type="number"
                          disabled={form.technologyFeeIncluded}
                          value={form.technologyFeeMonthly}
                          onChange={(e) =>
                            setForm({ ...form, technologyFeeMonthly: +e.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Technology included">
                        <div className="flex h-10 items-center gap-2">
                          <Switch
                            checked={form.technologyFeeIncluded}
                            onCheckedChange={(checked) =>
                              setForm({ ...form, technologyFeeIncluded: checked })
                            }
                          />
                          <span className="text-sm text-gray-600">
                            {form.technologyFeeIncluded ? "Included" : "Billed separately"}
                          </span>
                        </div>
                      </FormField>
                      <FormField label="Marketing rule">
                        <Select
                          value={form.marketingRule}
                          onValueChange={(value) =>
                            setForm({
                              ...form,
                              marketingRule: value as FranchiseModelTemplate["marketingRule"],
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PERCENT_OF_SALES">% of sales</SelectItem>
                            <SelectItem value="ACTUAL_EXPENSES">Actual expenses</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormField>
                      <FormField label="Marketing % (if sales-based)">
                        <Input
                          type="number"
                          value={form.marketingPercent}
                          onChange={(e) =>
                            setForm({ ...form, marketingPercent: +e.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Partner profit share (%)">
                        <Input
                          type="number"
                          value={form.partnerProfitSharePercent}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              partnerProfitSharePercent: +e.target.value,
                            })
                          }
                        />
                      </FormField>
                      <FormField label="Company profit share (%)">
                        <Input
                          type="number"
                          value={form.companyProfitSharePercent}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              companyProfitSharePercent: +e.target.value,
                            })
                          }
                        />
                      </FormField>
                      <FormField label="Agreement period (years)">
                        <Input
                          type="number"
                          value={form.agreementYears}
                          onChange={(e) =>
                            setForm({ ...form, agreementYears: +e.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Space min (sq.ft.)">
                        <Input
                          type="number"
                          value={form.spaceMinSqFt}
                          onChange={(e) =>
                            setForm({ ...form, spaceMinSqFt: +e.target.value })
                          }
                        />
                      </FormField>
                      <FormField label="Space max (sq.ft.)">
                        <Input
                          type="number"
                          value={form.spaceMaxSqFt}
                          onChange={(e) =>
                            setForm({ ...form, spaceMaxSqFt: +e.target.value })
                          }
                        />
                      </FormField>
                    </div>
                  </FinanceSectionCard>

                  <FinanceSectionCard
                    title="Investment breakdown"
                    description="Customize line items for your partnership deck — add, remove, reorder, then Save"
                    actions={
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-1.5"
                          onClick={() => {
                            setLineDraft({ label: "", amount: "" });
                            setAddLineOpen(true);
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add line
                        </Button>
                        <span className="text-sm font-semibold text-gray-900 tabular-nums">
                          Total {formatRupee(totalInvestment)}
                        </span>
                      </div>
                    }
                  >
                    <div className="overflow-hidden rounded-lg border border-gray-100">
                      <table className="min-w-full text-sm">
                        <FinanceTableHead>
                          <tr>
                            <FinanceTableTh className="w-24">Order</FinanceTableTh>
                            <FinanceTableTh>Particular</FinanceTableTh>
                            <FinanceTableTh className="w-44 text-right">Amount (₹)</FinanceTableTh>
                            <FinanceTableTh className="w-16 text-right"> </FinanceTableTh>
                          </tr>
                        </FinanceTableHead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {form.investmentLines.map((line, idx) => (
                            <tr key={line.clientKey} className="hover:bg-gray-50/60">
                              <td className="px-2 py-2">
                                <div className="flex justify-center gap-0.5">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    disabled={idx === 0}
                                    onClick={() => moveInvestmentLine(idx, -1)}
                                    aria-label="Move up"
                                  >
                                    <ChevronUp className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    disabled={idx === form.investmentLines.length - 1}
                                    onClick={() => moveInvestmentLine(idx, 1)}
                                    aria-label="Move down"
                                  >
                                    <ChevronDown className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                              <td className="px-4 py-2">
                                <Input
                                  placeholder="e.g. Kitchen equipment"
                                  value={line.label}
                                  onChange={(e) => {
                                    const lines = [...form.investmentLines];
                                    lines[idx] = { ...line, label: e.target.value };
                                    updateInvestmentLines(lines);
                                  }}
                                />
                              </td>
                              <td className="px-4 py-2">
                                <Input
                                  type="number"
                                  min={0}
                                  className="text-right tabular-nums"
                                  value={line.amount}
                                  onChange={(e) => {
                                    const lines = [...form.investmentLines];
                                    lines[idx] = {
                                      ...line,
                                      amount: Number(e.target.value) || 0,
                                    };
                                    updateInvestmentLines(lines);
                                  }}
                                />
                              </td>
                              <td className="px-2 py-2 text-right">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-red-600 hover:text-red-700"
                                  disabled={form.investmentLines.length <= 1}
                                  onClick={() =>
                                    updateInvestmentLines(
                                      form.investmentLines.filter((_, i) => i !== idx),
                                    )
                                  }
                                  aria-label="Remove line"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-gray-50 font-semibold">
                            <td className="px-4 py-3" colSpan={2}>
                              Total investment
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-gray-900">
                              {totalInvestment.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3 text-right text-xs font-normal text-gray-500">
                              {formatRupee(totalInvestment)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </FinanceSectionCard>

                  <FinanceInfoBanner>
                    <strong className="text-gray-900">Payout logic — </strong>
                    {m === "FOFO"
                      ? "Royalty, technology, and marketing % apply to order revenue; partner receives the remainder after branch operating expenses."
                      : "60% / 40% partner vs company on net (revenue minus branch expenses). Marketing uses actual branch_marketing expenses for reporting."}
                  </FinanceInfoBanner>
                </>
              )}
            </TabsContent>
          ))}
        </Tabs>

        <FinanceFormDialog
          open={addLineOpen}
          onOpenChange={setAddLineOpen}
          title="Add investment line"
          description="Appears in the partnership deck breakdown — save the template when done editing"
          footer={
            <>
              <Button type="button" variant="outline" onClick={() => setAddLineOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!lineDraft.label.trim()}
                onClick={() => {
                  if (!form) return;
                  const row = newInvestmentRow();
                  updateInvestmentLines([
                    ...form.investmentLines,
                    {
                      ...row,
                      label: lineDraft.label.trim(),
                      amount: Number(lineDraft.amount) || 0,
                    },
                  ]);
                  setAddLineOpen(false);
                  setLineDraft({ label: "", amount: "" });
                }}
              >
                Add to list
              </Button>
            </>
          }
        >
          <div className="space-y-1.5">
            <FinanceFieldLabel>Particular</FinanceFieldLabel>
            <Input
              placeholder="e.g. Kitchen equipment"
              value={lineDraft.label}
              onChange={(e) => setLineDraft({ ...lineDraft, label: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>Amount (₹)</FinanceFieldLabel>
            <Input
              type="number"
              min={0}
              value={lineDraft.amount}
              onChange={(e) => setLineDraft({ ...lineDraft, amount: e.target.value })}
            />
          </div>
        </FinanceFormDialog>
      </div>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <FinanceFieldLabel>{label}</FinanceFieldLabel>
      {children}
    </div>
  );
}