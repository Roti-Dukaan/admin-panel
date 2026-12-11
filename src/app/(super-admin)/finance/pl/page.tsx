"use client";

import { useState } from "react";
import { Header } from "@/components/layout/header";
import { financeExpenseApi, type FinancePlReport } from "@/lib/api/finance-expense.api";
import { formatRupee } from "@/features/menu/utils/menu-pricing";
import {
  FinanceCenteredLoader,
  FinanceFieldLabel,
  FinanceFilterCard,
  FinanceStatCard,
} from "@/features/finance/components/finance-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BarChart3 } from "lucide-react";

function monthRange() {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    from: from.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

export default function FinancePlPage() {
  const initial = monthRange();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [report, setReport] = useState<FinancePlReport | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    try {
      const res = await financeExpenseApi.hq.profitAndLoss({ from, to });
      setReport(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="P&L (orders vs expenses)"
        subtitle="Revenue from delivered / picked-up orders minus approved & paid expenses"
      />
      <div className="p-6 space-y-6">
        <FinanceFilterCard>
          <div className="space-y-1.5">
            <FinanceFieldLabel>From</FinanceFieldLabel>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <FinanceFieldLabel>To</FinanceFieldLabel>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <Button onClick={run} disabled={loading} className="gap-2">
            <BarChart3 className="h-4 w-4" />
            {loading ? "Running…" : "Run report"}
          </Button>
        </FinanceFilterCard>

        {loading && <FinanceCenteredLoader />}

        {report && !loading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FinanceStatCard
              label="Order revenue"
              value={formatRupee(report.revenue)}
              sub={`${report.orderCount} orders`}
            />
            <FinanceStatCard label="Branch expenses" value={formatRupee(report.branchExpenses)} />
            <FinanceStatCard label="Company expenses" value={formatRupee(report.companyExpenses)} />
            <FinanceStatCard
              label="Gross profit"
              value={formatRupee(report.grossProfit)}
              highlight={report.grossProfit >= 0 ? "positive" : "negative"}
            />
          </div>
        )}
      </div>
    </div>
  );
}