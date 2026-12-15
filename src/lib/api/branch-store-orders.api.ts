import { apiClient } from "./http";

function unwrap<T>(response: { data: { success?: boolean; data: T } }): T {
  return response.data.data;
}

export type BranchStoreCollectMethod = "COUNTER_CASH" | "PAYMENT_LINK" | "UPI_QR";

export interface BranchStoreMenuItem {
  id: string;
  name: string;
  unitPrice: number;
  imageUrl?: string | null;
  hasVariants: boolean;
  variants: { id: string; name: string; unitPrice: number }[];
}

export interface BranchStoreCartLine {
  foodItemId: string;
  foodItemVariantId?: string;
  quantity: number;
}

export interface BranchStoreQuote {
  pricing: { grandTotal: number; currency?: string };
}

export interface BranchStorePlaceResult {
  checkoutSessionId: string;
  checkoutReference?: string;
  amountPayable: number;
  storeCollectMethod: BranchStoreCollectMethod;
  salesChannel: string;
  paymentId?: string;
  paymentStatus?: string;
  paymentLinkUrl?: string;
  paymentLinkId?: string;
  order?: {
    id: string;
    orderNumber: string;
    status: string;
    grandTotal: number;
    salesChannel?: string;
    storeCollectMethod?: string;
  };
  qr?: {
    razorpayQrId?: string;
    qrImageUrl?: string;
    qrImageContent?: string | null;
    expiresAt?: string;
  };
}

export const branchStoreOrdersApi = {
  getMenu: async (search?: string): Promise<BranchStoreMenuItem[]> =>
    unwrap(
      await apiClient.get("/admin/branch/store-orders/menu", {
        params: search ? { search } : undefined,
      }),
    ),

  quote: async (items: BranchStoreCartLine[]): Promise<BranchStoreQuote> =>
    unwrap(await apiClient.post("/admin/branch/store-orders/quote", { items })),

  placeOrder: async (body: {
    customerPhone: string;
    customerName?: string;
    collectMethod: BranchStoreCollectMethod;
    specialInstructions?: string;
    items: BranchStoreCartLine[];
  }): Promise<BranchStorePlaceResult> =>
    unwrap(await apiClient.post("/admin/branch/store-orders", body)),

  paymentStatus: async (checkoutSessionId: string) =>
    unwrap(
      await apiClient.get(`/admin/branch/store-orders/checkout/${checkoutSessionId}/payment-status`),
    ),

  confirmCounterPayment: async (orderId: string) =>
    unwrap(
      await apiClient.post(`/admin/branch/store-orders/orders/${orderId}/confirm-counter-payment`),
    ),
};