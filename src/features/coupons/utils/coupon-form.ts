import type {
  Coupon,
  CouponDeliveryType,
  CouponDiscountType,
  CouponOrderType,
  CreateCouponInput,
} from "../types/coupon";

export function normalizeDiscountType(value: unknown): CouponDiscountType {
  const raw = String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  if (raw === "PERCENTAGE" || raw === "PERCENT" || raw === "PCT") {
    return "PERCENTAGE";
  }
  return "FLAT";
}

export function normalizeOrderTypes(value: unknown): CouponOrderType[] {
  if (!Array.isArray(value)) return ["REALTIME_ONLY"];
  const allowed = new Set<CouponOrderType>(["REALTIME_ONLY", "SUBSCRIPTION_ONLY"]);
  const next = value
    .map((item) => String(item).trim().toUpperCase() as CouponOrderType)
    .filter((item): item is CouponOrderType => allowed.has(item));
  return next.length ? next : ["REALTIME_ONLY"];
}

export function normalizeDeliveryTypes(value: unknown): CouponDeliveryType[] {
  if (!Array.isArray(value)) return ["QUICK", "SCHEDULED"];
  const allowed = new Set<CouponDeliveryType>(["QUICK", "SCHEDULED", "PICKUP"]);
  const next = value
    .map((item) => String(item).trim().toUpperCase() as CouponDeliveryType)
    .filter((item): item is CouponDeliveryType => allowed.has(item));
  return next.length ? next : ["QUICK", "SCHEDULED"];
}

export function couponToFormInput(coupon: Coupon): CreateCouponInput {
  return {
    code: coupon.code,
    title: coupon.title,
    description: coupon.description ?? "",
    discountType: normalizeDiscountType(coupon.discountType),
    discountValue: coupon.discountValue,
    minOrderValue: coupon.minOrderValue,
    maxDiscountAmount: coupon.maxDiscountAmount ?? undefined,
    totalUsageLimit: coupon.totalUsageLimit ?? undefined,
    perUserUsageLimit: coupon.perUserUsageLimit ?? undefined,
    validFrom: coupon.validFrom,
    validTill: coupon.validTill,
    active: coupon.active,
    applicableBranchIds: coupon.applicableBranchIds ?? [],
    applicableOrderTypes: normalizeOrderTypes(coupon.applicableOrderTypes),
    applicableFoodItemIds: coupon.applicableFoodItemIds ?? [],
    freeItemUnits: coupon.freeItemUnits ?? 1,
    applicableDeliveryTypes: normalizeDeliveryTypes(coupon.applicableDeliveryTypes),
    firstOrderOnly: coupon.firstOrderOnly,
    autoApply: coupon.autoApply,
  };
}

export function defaultCouponFormInput(): CreateCouponInput {
  return {
    code: "",
    title: "",
    description: "",
    discountType: "FLAT",
    discountValue: 10,
    minOrderValue: 0,
    validFrom: new Date().toISOString(),
    validTill: new Date(Date.now() + 30 * 86400000).toISOString(),
    active: true,
    applicableBranchIds: [],
    applicableOrderTypes: ["REALTIME_ONLY"],
    applicableFoodItemIds: [],
    freeItemUnits: 1,
    applicableDeliveryTypes: ["QUICK", "SCHEDULED", "PICKUP"],
    firstOrderOnly: false,
    autoApply: false,
  };
}