"use client";

import { useState } from "react";
import { Header } from "@/components/layout/header";
import { financeExpenseApi, type FinancePlReport } from "@/lib/api/finance-expense.api";
import { formatRupee } from "@/features/menu/utils/menu-pricing";
import { Loader2 } from "lucide-react";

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
      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4">
          <div>
            <label className="text-xs font-bold uppercase text-gray-400">From</label>
            <input
              type="date"
              className="mt-1 block rounded-lg border px-3 py-2 text-sm"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-gray-400">To</label>
            <input
              type="date"
              className="mt-1 block rounded-lg border px-3 py-2 text-sm"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={run}
            disabled={loading}
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Loading…" : "Run report"}
          </button>
        </div>

        {loading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-gray-400" />}

        {report && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <PlCard label="Order revenue" value={formatRupee(report.revenue)} sub={`${report.orderCount} orders`} />
            <PlCard label="Branch expenses" value={formatRupee(report.branchExpenses)} />
            <PlCard label="Company expenses" value={formatRupee(report.companyExpenses)} />
            <PlCard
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

function PlCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: "positive" | "negative";
}) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{label}</p>
      <p
        className={`mt-1 text-2xl font-bold ${
          highlight === "positive"
            ? "text-emerald-700"
            : highlight === "negative"
              ? "text-red-600"
              : "text-gray-900"
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
    </div>
  );
}