"use client";

import type { FoodItem } from "../types/menu";
import {
  hasMenuCatalogDiscount,
  menuCustomerUnitPrice,
  menuItemNamedVariants,
} from "../utils/menu-pricing";

type Props = {
  food: Pick<FoodItem, "basePrice" | "discountPrice" | "variants" | "price">;
  mode?: "edit" | "view";
};

export function CatalogPricingSummary({ food, mode = "edit" }: Props) {
  const namedVariants = menuItemNamedVariants(food);
  const onSale = hasMenuCatalogDiscount(food);
  const customerPays = menuCustomerUnitPrice(food);

  return (
    <div
      className={`rounded-lg border px-3 py-2.5 text-sm ${
        namedVariants.length > 0 || onSale
          ? "border-amber-200 bg-amber-50/80 text-amber-950"
          : "border-gray-200 bg-gray-50 text-gray-800"
      }`}
    >
      <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
        Stored catalog pricing {mode === "edit" ? "(what is saved today)" : ""}
      </p>
      <ul className="mt-1.5 space-y-1">
        <li>
          <span className="text-gray-600">Regular (MRP):</span>{" "}
          <span className="font-semibold">₹{food.basePrice}</span>
        </li>
        <li>
          <span className="text-gray-600">Discount field in DB:</span>{" "}
          <span className="font-semibold">
            {food.discountPrice != null && food.discountPrice > 0
              ? `₹${food.discountPrice}`
              : "None"}
          </span>
        </li>
        {namedVariants.length > 0 && (
          <li>
            <span className="text-gray-600">Variants:</span>{" "}
            {namedVariants.map((v, i) => (
              <span key={v.id ?? i} className="font-medium">
                {i > 0 ? "; " : ""}
                {v.name} ₹{v.price}
                {v.isDefault ? " (default)" : ""}
              </span>
            ))}
          </li>
        )}
        <li>
          <span className="text-gray-600">Customer pays (pre-GST):</span>{" "}
          <span className="font-semibold">₹{customerPays}</span>
        </li>
      </ul>
      {namedVariants.length > 0 && (
        <p className="mt-2 text-xs text-amber-900">
          This item uses variant prices—the menu list follows the <strong>default variant</strong>,
          not the regular price field. Change the variant price below to update what customers pay.
        </p>
      )}
      {onSale && (
        <p className="mt-2 text-xs text-amber-900">
          A discounted price is stored even if you did not add it manually (e.g. CSV import).
          Clear &quot;Discounted price&quot; below if customers should pay the full regular price.
        </p>
      )}
      {!onSale && namedVariants.length === 0 && food.basePrice !== customerPays && (
        <p className="mt-2 text-xs text-amber-900">
          Regular price and customer price differ—check variants or refresh the menu list after saving.
        </p>
      )}
    </div>
  );
}