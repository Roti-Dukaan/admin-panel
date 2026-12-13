"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { recipesApi, type MenuRecipe, type RecipeLine } from "@/lib/api/recipes.api";
import { foodItemApi } from "@/lib/api/food.api";
import { branchStockApi, type InventoryItem } from "@/lib/api/branch-stock.api";
import {
  FinanceFieldLabel,
  FinanceFormDialog,
  FinanceSectionCard,
} from "@/features/finance/components/finance-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type Mode = "hq" | "branch";

const emptyLine = (): RecipeLine => ({
  inventoryItemId: "",
  quantity: 1,
  lineNotes: "",
});

export function RecipesWorkspace({ mode }: { mode: Mode }) {
  const api = mode === "hq" ? recipesApi.hq : recipesApi.branch;
  const [items, setItems] = useState<MenuRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<MenuRecipe | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [foodOptions, setFoodOptions] = useState<{ id: string; name: string }[]>([]);
  const [stockItems, setStockItems] = useState<InventoryItem[]>([]);
  const [formFoodItemId, setFormFoodItemId] = useState("");
  const [prepNotes, setPrepNotes] = useState("");
  const [lines, setLines] = useState<RecipeLine[]>([emptyLine()]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.list({ search: search || undefined, limit: 100 });
      setItems(res.data.data.items);
      if (selected) {
        const still = res.data.data.items.find((r) => r.id === selected.id);
        setSelected(still ?? null);
      }
    } catch {
      toast.error("Failed to load recipes");
    } finally {
      setLoading(false);
    }
  }, [api, search]);

  useEffect(() => {
    const t = setTimeout(() => load(), 200);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (mode !== "hq" || !dialogOpen) return;
    Promise.all([
      foodItemApi.listAll({ isAvailable: true }),
      branchStockApi.listMasterItems(),
    ]).then(([foods, stock]) => {
      setFoodOptions(foods.map((f) => ({ id: f.id, name: f.name })));
      setStockItems(stock.data.data);
    });
  }, [mode, dialogOpen]);

  const openCreate = () => {
    setSelected(null);
    setFormFoodItemId("");
    setPrepNotes("");
    setLines([emptyLine()]);
    setDialogOpen(true);
  };

  const openEdit = (recipe: MenuRecipe) => {
    setSelected(recipe);
    setFormFoodItemId(recipe.foodItemId);
    setPrepNotes(recipe.prepNotes ?? "");
    setLines(
      recipe.lines.length
        ? recipe.lines.map((l) => ({
            inventoryItemId: l.inventoryItemId,
            quantity: l.quantity,
            lineNotes: l.lineNotes ?? "",
          }))
        : [emptyLine()],
    );
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const payloadLines = lines.filter((l) => l.inventoryItemId && l.quantity > 0);
    if (mode === "hq" && !selected && !formFoodItemId) {
      toast.error("Select a menu item");
      return;
    }
    if (!payloadLines.length) {
      toast.error("Add at least one ingredient");
      return;
    }
    setSaving(true);
    try {
      if (selected) {
        await recipesApi.hq.update(selected.id, {
          prepNotes,
          lines: payloadLines.map((l, i) => ({
            inventoryItemId: l.inventoryItemId,
            quantity: Number(l.quantity),
            sortOrder: i,
            lineNotes: l.lineNotes || undefined,
          })),
        });
        toast.success("Recipe updated");
      } else {
        await recipesApi.hq.create({
          foodItemId: formFoodItemId,
          prepNotes,
          lines: payloadLines.map((l, i) => ({
            inventoryItemId: l.inventoryItemId,
            quantity: Number(l.quantity),
            sortOrder: i,
            lineNotes: l.lineNotes || undefined,
          })),
        });
        toast.success("Recipe created");
      }
      setDialogOpen(false);
      await load();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Save failed";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (recipe: MenuRecipe) => {
    try {
      await recipesApi.hq.archive(recipe.id);
      toast.success("Recipe archived");
      setSelected(null);
      await load();
    } catch {
      toast.error("Could not archive");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600 max-w-xl">
          {mode === "hq"
            ? "Define standard recipes (menu item → stock ingredients). All branches see the same version."
            : "HQ standard recipes for your kitchen — read only at the branch."}
        </p>
        {mode === "hq" && (
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            Add recipe
          </Button>
        )}
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          className="pl-10"
          placeholder="Search menu item…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : !items.length ? (
        <FinanceSectionCard title="No recipes">
          <p className="text-sm text-gray-600">
            {mode === "hq"
              ? "Create a recipe for each menu item so branches prepare food the same way."
              : "HQ has not published any recipes yet."}
          </p>
        </FinanceSectionCard>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <FinanceSectionCard title="Recipes">
            <ul className="divide-y divide-gray-100">
              {items.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(r)}
                    className={`w-full text-left px-2 py-3 hover:bg-gray-50 rounded-lg ${selected?.id === r.id ? "bg-orange-50" : ""}`}
                  >
                    <p className="font-medium text-gray-900">{r.foodItem.name}</p>
                    <p className="text-xs text-gray-500">
                      {r.lines.length} ingredients · {r.foodItem.category?.name}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </FinanceSectionCard>

          {selected && (
            <FinanceSectionCard
              title={selected.foodItem.name}
              description={selected.prepNotes || "Standard HQ recipe"}
            >
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="outline">{selected.foodItem.sku || "No SKU"}</Badge>
                {!selected.isActive && <Badge variant="secondary">Archived</Badge>}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="pb-2">Ingredient</th>
                    <th className="pb-2">Qty</th>
                    <th className="pb-2">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.lines.map((line) => (
                    <tr key={line.id ?? line.inventoryItemId} className="border-b border-gray-50">
                      <td className="py-2 font-medium">{line.inventoryItem?.name}</td>
                      <td className="py-2 tabular-nums">{line.quantity}</td>
                      <td className="py-2 text-gray-600">{line.inventoryItem?.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {mode === "hq" && (
                <div className="flex gap-2 mt-4">
                  <Button variant="outline" size="sm" onClick={() => openEdit(selected)}>
                    Edit
                  </Button>
                  {selected.isActive && (
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleArchive(selected)}>
                      Archive
                    </Button>
                  )}
                </div>
              )}
            </FinanceSectionCard>
          )}
        </div>
      )}

      {mode === "hq" && (
        <FinanceFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title={selected ? "Edit recipe" : "New standard recipe"}
          description="Link one menu item to stock ingredients (from Inventory catalog)."
          footer={
            <>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            {!selected && (
              <div className="space-y-1.5">
                <FinanceFieldLabel>Menu item</FinanceFieldLabel>
                <Select modal={false} value={formFoodItemId || "__none__"} onValueChange={(v) => setFormFoodItemId(v === "__none__" ? "" : v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select item" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Select…</SelectItem>
                    {foodOptions.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <FinanceFieldLabel>Prep notes</FinanceFieldLabel>
              <Textarea
                value={prepNotes}
                onChange={(e) => setPrepNotes(e.target.value)}
                placeholder="Steps, timing, plating…"
                rows={3}
              />
            </div>
            <a className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Ingredients
            </a>
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-12 items-end border-b border-gray-100 pb-3">
                <div className="sm:col-span-5 space-y-1">
                  <FinanceFieldLabel>Stock item</FinanceFieldLabel>
                  <Select
                    modal={false}
                    value={line.inventoryItemId || "__none__"}
                    onValueChange={(v) => {
                      const next = [...lines];
                      next[index] = { ...next[index], inventoryItemId: v === "__none__" ? "" : v };
                      setLines(next);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Ingredient" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Select…</SelectItem>
                      {stockItems.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name} ({s.unit})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <FinanceFieldLabel>Quantity</FinanceFieldLabel>
                  <Input
                    type="number"
                    min={0}
                    step="0.001"
                    value={line.quantity}
                    onChange={(e) => {
                      const next = [...lines];
                      next[index] = { ...next[index], quantity: Number(e.target.value) };
                      setLines(next);
                    }}
                  />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <FinanceFieldLabel>Note</FinanceFieldLabel>
                  <Input
                    value={line.lineNotes ?? ""}
                    onChange={(e) => {
                      const next = [...lines];
                      next[index] = { ...next[index], lineNotes: e.target.value };
                      setLines(next);
                    }}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="sm:col-span-1 text-red-500"
                  disabled={lines.length <= 1}
                  onClick={() => setLines(lines.filter((_, i) => i !== index))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setLines([...lines, emptyLine()])}>
              Add ingredient
            </Button>
          </div>
        </FinanceFormDialog>
      )}
    </div>
  );
}