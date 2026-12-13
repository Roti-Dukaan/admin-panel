import { apiClient } from "./http";

export interface BranchFulfillmentSettings {
  branchName: string;
  globalAllowStorePickup: boolean;
  globalAllowScheduledDelivery: boolean;
  globalAllowInstantDelivery: boolean;
  allowStorePickup: boolean;
  allowScheduledOrders: boolean;
  allowInstantOrders: boolean;
  effectiveAllowStorePickup: boolean;
  effectiveAllowScheduledDelivery: boolean;
  effectiveAllowInstantDelivery: boolean;
}

export type UpdateBranchFulfillmentPayload = {
  allowStorePickup?: boolean;
  allowScheduledOrders?: boolean;
  allowInstantOrders?: boolean;
};

function unwrap<T>(promise: Promise<{ data: { success: boolean; data: T } }>): Promise<T> {
  return promise.then((res) => res.data.data);
}

export const branchFulfillmentApi = {
  get: (): Promise<BranchFulfillmentSettings> =>
    unwrap(apiClient.get("/admin/branch/fulfillment")),
  update: (payload: UpdateBranchFulfillmentPayload): Promise<BranchFulfillmentSettings> =>
    unwrap(apiClient.patch("/admin/branch/fulfillment", payload)),
};