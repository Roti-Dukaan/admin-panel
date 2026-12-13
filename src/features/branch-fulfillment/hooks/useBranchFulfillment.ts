"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  branchFulfillmentApi,
  type BranchFulfillmentSettings,
  type UpdateBranchFulfillmentPayload,
} from "@/lib/api/branch-fulfillment.api";

export const BRANCH_FULFILLMENT_QUERY_KEY = ["branch", "fulfillment"] as const;

export function useBranchFulfillment() {
  return useQuery({
    queryKey: BRANCH_FULFILLMENT_QUERY_KEY,
    queryFn: () => branchFulfillmentApi.get(),
    staleTime: 30 * 1000,
    retry: 1,
  });
}

export function useUpdateBranchFulfillment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateBranchFulfillmentPayload) => branchFulfillmentApi.update(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: BRANCH_FULFILLMENT_QUERY_KEY });
      const previous = queryClient.getQueryData<BranchFulfillmentSettings>(
        BRANCH_FULFILLMENT_QUERY_KEY,
      );
      if (previous) {
        const allowStorePickup = payload.allowStorePickup ?? previous.allowStorePickup;
        const allowScheduledOrders = payload.allowScheduledOrders ?? previous.allowScheduledOrders;
        const allowInstantOrders = payload.allowInstantOrders ?? previous.allowInstantOrders;
        queryClient.setQueryData<BranchFulfillmentSettings>(BRANCH_FULFILLMENT_QUERY_KEY, {
          ...previous,
          allowStorePickup,
          allowScheduledOrders,
          allowInstantOrders,
          effectiveAllowStorePickup:
            previous.globalAllowStorePickup && allowStorePickup,
          effectiveAllowScheduledDelivery:
            previous.globalAllowScheduledDelivery && allowScheduledOrders,
          effectiveAllowInstantDelivery:
            previous.globalAllowInstantDelivery && allowInstantOrders,
        });
      }
      return { previous };
    },
    onSuccess: (data) => {
      queryClient.setQueryData(BRANCH_FULFILLMENT_QUERY_KEY, data);
      toast.success("Branch settings saved");
    },
    onError: (error: { response?: { data?: { message?: string } } }, _v, context) => {
      if (context?.previous) {
        queryClient.setQueryData(BRANCH_FULFILLMENT_QUERY_KEY, context.previous);
      }
      toast.error(error.response?.data?.message || "Failed to update branch settings");
    },
  });
}