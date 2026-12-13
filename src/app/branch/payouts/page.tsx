"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import {
  financeExpenseApi,
  type BranchPayoutAnalytics,
  type BranchPayout,
} from "@/lib/api/finance-expense.api";
import {
  BRANCH_OWNERSHIP,
  branchHasFranchisePayouts,
  type BranchOwnershipModel,
} from "@/lib/constants/branch-ownership";
import { formatRupee } from "@/features/menu/utils/menu-pricing";
import {
  FinanceCenteredLoader,
  FinanceEmptyRow,
  FinanceSectionCard,
  FinanceStatCard,
  FinanceTableBody,
  FinanceTableHead,
  FinanceTableTh,
} from "@/features/finance/components/finance-ui";
import { Badge } from "@/components/ui/badge";
import { useAdminAuthStore } from "@/features/admin-auth/store/admin-auth-store";
import { adminAuthApi } from "@/features/admin-auth/api/admin-auth.api";

export default function BranchPayoutsPage() {
  const router = useRouter();
  const ownershipFromStore = useAdminAuthStore((s) => s.user?.branch?.ownershipModel);
  const [ownershipReady, setOwnershipReady] = useState(!!ownershipFromStore);
  const [data, setData] = useState<BranchPayoutAnalytics | null>(null);
  const [list, setList] = useState<BranchPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ownershipFromStore) {
      setOwnershipReady(true);
      return;
    }
    let cancelled = false;
    adminAuthApi
      .me()
      .then((me) => {
        if (cancelled) return;
        const model = me.branch?.ownershipModel;
        const store = useAdminAuthStore.getState();
        if (store.user && me.branch) {
          store.setUser({ ...store.user, branch: me.branch, branchId: me.branchId ?? store.user.branchId });
        }
        if (!branchHasFranchisePayouts(model)) {
          router.replace("/branch/dashboard");
          return;
        }
        setOwnershipReady(true);
      })
      .catch(() => {
        if (!cancelled) router.replace("/branch/dashboard");
      });
    return () => {
      cancelled = true;
    };
  }, [ownershipFromStore, router]);

  useEffect(() => {
    if (!ownershipReady) return;
    if (!branchHasFranchisePayouts(ownershipFromStore)) {
      router.replace("/branch/dashboard");
    }
  }, [ownershipReady, ownershipFromStore, router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const analyticsRes = await financeExpenseApi.branch.payoutAnalytics();
      const payload = analyticsRes.data.data;
      if (!payload.franchisePayoutsEnabled) {
        router.replace("/branch/dashboard");
        return;
      }
      setData(payload);
      const listRes = await financeExpenseApi.branch.listPayouts({ limit: 20 });
      setList(listRes.data.data.items);
    } catch {
      setError("Unable to load payout analytics.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!ownershipReady || !branchHasFranchisePayouts(ownershipFromStore)) return;
    load();
  }, [load, ownershipReady, ownershipFromStore]);

  const model = data?.branch.ownershipModel as BranchOwnershipModel | undefined;
  const ownershipLabel = model ? BRANCH_OWNERSHIP[model]?.fullName : "";
  const period = data?.currentPeriod;
  const hasBreakdown = period && "partnerPayout" in period;

  if (!ownershipReady || !branchHasFranchisePayouts(ownershipFromStore)) {
    return <FinanceCenteredLoader />;
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Header
        title="Payout analytics"
        subtitle="Revenue, expenses, and settlement status for your location"
      />
      <div className="p-6 space-y-6">
        {loading && <FinanceCenteredLoader />}
        {error && (
          <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {data?.franchisePayoutsEnabled && hasBreakdown && !loading && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <span className="font-medium text-gray-900">{data.branch.name}</span>
              <Badge variant="outline">{model}</Badge>
              <span className="text-gray-400">·</span>
              <span>{ownershipLabel}</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FinanceStatCard
                label="MTD order revenue"
                value={formatRupee(period.revenue)}
                sub={`${period.orderCount} orders`}
              />
              <FinanceStatCard
                label="MTD branch expenses"
                value={formatRupee(period.branchExpenses)}
              />
              <FinanceStatCard
                label="Est. partner payout (MTD)"
                value={formatRupee(period.partnerPayout)}
                highlight="positive"
              />
              <FinanceStatCard
                label="Paid YTD"
                value={formatRupee(data.payouts.paidTotalYtd)}
                sub={`Pending ${formatRupee(data.payouts.pendingTotal)}`}
              />
            </div>

            <FinanceSectionCard title="Payout history" description="Settlements processed by HQ finance">
              <div className="overflow-hidden rounded-lg border border-gray-100">
                <table className="min-w-full text-sm">
                  <FinanceTableHead>
                    <tr>
                      <FinanceTableTh>Period</FinanceTableTh>
                      <FinanceTableTh>Net amount</FinanceTableTh>
                      <FinanceTableTh>Status</FinanceTableTh>
                    </tr>
                  </FinanceTableHead>
                  <FinanceTableBody>
                    {list.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50/80">
                        <td className="px-4 py-3 text-gray-600">
                          {new Date(p.periodStart).toLocaleDateString("en-IN")} –{" "}
                          {new Date(p.periodEnd).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums">
                          {formatRupee(p.netAmount)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline">{p.status}</Badge>
                        </td>
                      </tr>
                    ))}
                    {!list.length && (
                      <FinanceEmptyRow colSpan={3} message="No payouts recorded yet." />
                    )}
                  </FinanceTableBody>
                </table>
              </div>
            </FinanceSectionCard>
          </>
        )}
      </div>
    </div>
  );
}