import type { FoodItem } from '../types/menu';

export function menuItemNamedVariants(food: Pick<FoodItem, 'variants'>) {
  return (food.variants ?? []).filter((variant) => variant.name.trim());
}

export function hasMenuCatalogDiscount(food: Pick<FoodItem, 'basePrice' | 'discountPrice' | 'variants'>): boolean {
  if (menuItemNamedVariants(food).length > 0) return false;
  const discount = food.discountPrice;
  const base = food.basePrice;
  return (
    discount != null &&
    Number.isFinite(discount) &&
    discount > 0 &&
    Number.isFinite(base) &&
    base > discount + 0.009
  );
}

/** Price customers pay before GST (matches app catalog logic). */
export function menuCustomerUnitPrice(food: Pick<FoodItem, 'price' | 'basePrice' | 'discountPrice' | 'variants'>): number {
  const variants = menuItemNamedVariants(food);
  if (variants.length > 0) {
    const preferred =
      variants.find((variant) => variant.isDefault && variant.isAvailable)
      ?? variants.find((variant) => variant.isAvailable)
      ?? variants[0];
    return Number(preferred?.price ?? food.basePrice);
  }
  if (hasMenuCatalogDiscount(food) && food.discountPrice != null) {
    return food.discountPrice;
  }
  return food.basePrice;
}

export function formatRupee(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  if (amount > 99999) return `${(amount / 100000).toFixed(1)}L`;
  return String(amount);
}