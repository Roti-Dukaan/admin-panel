"use client";

import { CalendarClock, Loader2, Store, Zap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  useBranchFulfillment,
  useUpdateBranchFulfillment,
} from "@/features/branch-fulfillment/hooks/useBranchFulfillment";

function SettingRow({
  icon,
  title,
  description,
  checked,
  disabled,
  onCheckedChange,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0 border-b border-gray-100 last:border-0">
      <div className="flex gap-3 min-w-0">
        <div className="mt-0.5 text-orange-500 shrink-0">{icon}</div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{description}</p>
        </div>
      </div>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export function BranchSettingsFulfillment() {
  const { data, isLoading, isError, refetch, error } = useBranchFulfillment();
  const updateMutation = useUpdateBranchFulfillment();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-10 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </CardContent>
      </Card>
    );
  }

  if (isError || !data) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    const hint =
      status === 404
        ? "The API route is missing — restart the backend (npm run start:dev in dukaan-backend)."
        : status === 403
          ? "Your account cannot access branch fulfillment settings."
          : "Check that you are signed in as a branch manager with a branch assigned.";

    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order types</CardTitle>
          <CardDescription>Could not load settings.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-2">{hint}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-sm font-medium text-orange-600 hover:underline"
          >
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  const globalInstant = data.globalAllowInstantDelivery !== false;
  const allowInstantOrders = data.allowInstantOrders !== false;
  const pickupDisabled = updateMutation.isPending || !data.globalAllowStorePickup;
  const scheduledDisabled = updateMutation.isPending || !data.globalAllowScheduledDelivery;
  const instantDisabled = updateMutation.isPending || !globalInstant;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Order types</CardTitle>
        <CardDescription>
          Turn pickup, instant, and scheduled delivery on or off for <strong>{data.branchName}</strong>.
          Business-wide options must be enabled by your admin first.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SettingRow
          icon={<Store className="h-5 w-5" />}
          title="Store pickup"
          description={
            data.globalAllowStorePickup
              ? data.allowStorePickup
                ? "Customers can collect orders at your branch."
                : "Only delivery orders — no in-store pickup."
              : "Pickup is off for the whole business. Ask admin to enable it under Settings → Delivery."
          }
          checked={data.allowStorePickup}
          disabled={pickupDisabled}
          onCheckedChange={(v) => updateMutation.mutate({ allowStorePickup: v })}
        />
        <SettingRow
          icon={<Zap className="h-5 w-5" />}
          title="Instant delivery"
          description={
            globalInstant
              ? allowInstantOrders
                ? "Customers can order ASAP delivery from your branch."
                : "Only scheduled or pickup — instant delivery is hidden."
              : "Instant delivery is off business-wide. Ask admin to enable it under Settings → Delivery."
          }
          checked={allowInstantOrders}
          disabled={instantDisabled}
          onCheckedChange={(v) => updateMutation.mutate({ allowInstantOrders: v })}
        />
        <SettingRow
          icon={<CalendarClock className="h-5 w-5" />}
          title="Scheduled delivery"
          description={
            data.globalAllowScheduledDelivery
              ? data.allowScheduledOrders
                ? "Customers can choose a future delivery slot for your branch."
                : "Only ASAP delivery — scheduled slots are hidden."
              : "Scheduled delivery is off business-wide. Ask admin to enable it under Settings → Delivery."
          }
          checked={data.allowScheduledOrders}
          disabled={scheduledDisabled}
          onCheckedChange={(v) => updateMutation.mutate({ allowScheduledOrders: v })}
        />
      </CardContent>
    </Card>
  );
}