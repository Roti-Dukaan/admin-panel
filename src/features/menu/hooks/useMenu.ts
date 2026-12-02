import { create } from 'zustand';
import { FoodItem, FoodItemFormData, FoodItemVariant, MenuFilters, Availability, HealthTag, Category, HEALTH_TAG_CONFIG, CUSTOMER_LABEL_CONFIG, CustomerLabel } from '../types/menu';
import { categoryApi } from '@/lib/api/category.api';
import { foodItemApi } from '@/lib/api/food.api';
import type { ApiCategory, ApiFoodItem } from '@/lib/types/api';
import { resolveCatalogImageUrl } from '@/lib/utils/catalog-image';
import {
  buildMenuExportCsv,
  downloadCsv,
  importRowToPayload,
  parseMenuImportCsv,
  resolveCategoryId,
} from '../utils/menu-csv';

function resolveImageUrl(url?: string | null): string {
  return resolveCatalogImageUrl(url) || '/foods/placeholder.jpg';
}

function mapApiCategoryToCategory(api: ApiCategory): Category {
  return {
    id: api.id,
    name: api.name,
    slug: api.slug,
    emoji: '🍽️',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100',
    imageUrl: api.imageUrl ? resolveImageUrl(api.imageUrl) : undefined,
    sortOrder: api.displayOrder,
    createdAt: new Date(api.createdAt).getTime(),
  };
}

function parseNutritionValue(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeDiscountPriceForSave(
  regularPrice: number,
  discountPrice: number | null | undefined,
): number | null {
  if (discountPrice == null || Number.isNaN(discountPrice) || discountPrice <= 0) {
    return null;
  }
  if (!Number.isFinite(regularPrice) || discountPrice >= regularPrice - 0.009) {
    return null;
  }
  return discountPrice;
}

function mapApiVariants(api: ApiFoodItem): FoodItemVariant[] {
  return (api.variants ?? []).map((variant) => ({
    id: variant.id,
    name: variant.name,
    price: Number(variant.price),
    isDefault: variant.isDefault,
    isAvailable: variant.isAvailable,
    sortOrder: variant.sortOrder,
  }));
}

function resolveListPrice(api: ApiFoodItem, variants: FoodItemVariant[]): number {
  if (variants.length > 0) {
    const preferred =
      variants.find((variant) => variant.isDefault && variant.isAvailable)
      ?? variants.find((variant) => variant.isAvailable)
      ?? variants[0];
    return Number(preferred?.price ?? api.basePrice);
  }
  const discount = api.discountPrice != null ? Number(api.discountPrice) : null;
  const base = Number(api.basePrice);
  if (discount != null && discount > 0) return discount;
  return base;
}

function toFormData(dto: Record<string, unknown>, imageFile: File): FormData {
  const fd = new FormData();
  Object.entries(dto).forEach(([key, value]) => {
    if (value === undefined) return;
    if (value === null) {
      fd.append(key, '');
      return;
    }
    if (key === 'variants') {
      fd.append('variants', JSON.stringify(value ?? []));
      return;
    }
    if (Array.isArray(value)) {
      // An empty array still needs a field so the backend can tell "clear it" from "not sent".
      if (value.length === 0) fd.append(key, '');
      else value.forEach((item) => fd.append(key, String(item)));
      return;
    }
    fd.append(key, String(value));
  });
  fd.append('image', imageFile);
  return fd;
}

function healthTagsFromApi(tags?: string[]): HealthTag[] {
  if (!tags?.length) return [];
  return tags
    .map((tag) => tag.toLowerCase().replace(/_/g, '-') as HealthTag)
    .filter((tag) => tag in HEALTH_TAG_CONFIG);
}

function healthTagsToApi(tags: HealthTag[]): string[] {
  return tags.map((tag) => tag.replace(/-/g, '_').toUpperCase());
}

function customerLabelsFromApi(labels?: string[]): CustomerLabel[] {
  if (!labels?.length) return [];
  return labels
    .map((label) => label.toLowerCase().replace(/_/g, '-') as CustomerLabel)
    .filter((label) => label in CUSTOMER_LABEL_CONFIG);
}

function customerLabelsToApi(labels: CustomerLabel[]): string[] {
  return labels.map((label) => label.replace(/-/g, '_').toUpperCase());
}

function mapApiFoodItemToFoodItem(api: ApiFoodItem, categories: Category[]): FoodItem {
  const category = categories.find(c => c.id === api.categoryId);
  const variants = mapApiVariants(api);
  return {
    id: api.id,
    name: api.name,
    slug: api.slug,
    description: api.description || '',
    shortDescription: api.shortDescription || '',
    category: category?.name || category?.slug || 'Uncategorized',
    price: resolveListPrice(api, variants),
    basePrice: Number(api.basePrice),
    discountPrice: api.discountPrice != null ? Number(api.discountPrice) : null,
    variants,
    preparationTime: api.preparationTime || 20,
    nutrition: {
      calories: api.calories != null ? Number(api.calories) : 0,
      protein: api.protein != null ? Number(api.protein) : 0,
      carbs: api.carbs != null ? Number(api.carbs) : 0,
      fats: api.fats != null ? Number(api.fats) : 0,
      fiber: api.fiber != null ? Number(api.fiber) : 0,
      servingSize: api.servingSize || '',
    },
    healthTags: healthTagsFromApi(api.healthTags),
    customerLabels: customerLabelsFromApi(api.customerLabels),
    availability: !api.isAvailable ? 'unavailable' : 'available',
    foodType: api.foodType ?? (api.isVeg ? 'VEG' : 'NON_VEG'),
    isFeatured: api.isFeatured,
    displayOnWebsite: api.isAvailable,
    bestPairedWith: [],
    imageUrl: resolveImageUrl(api.imageUrl),
    galleryImages: (api.gallery || []).map(resolveImageUrl),
    sortOrder: api.sortOrder ?? 0,
    createdAt: new Date(api.createdAt).getTime(),
    updatedAt: new Date(api.updatedAt).getTime(),
  };
}

export function sortFoodsByDisplayOrder(foods: FoodItem[]): FoodItem[] {
  return [...foods].sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
}

function foodSortOrdersNeedRepair(foods: FoodItem[]): boolean {
  if (foods.length < 2) return false;
  const sorted = sortFoodsByDisplayOrder(foods);
  return sorted.some((food, index) => food.sortOrder !== index);
}

async function persistFoodDisplayOrder(foods: FoodItem[]): Promise<FoodItem[]> {
  const sorted = sortFoodsByDisplayOrder(foods);
  const updates = sorted
    .map((food, index) => ({ food, index }))
    .filter(({ food, index }) => food.sortOrder !== index);
  if (!updates.length) {
    return sorted;
  }
  await Promise.all(
    updates.map(({ food, index }) => foodItemApi.update(food.id, { sortOrder: index })),
  );
  return sorted.map((food, index) => ({ ...food, sortOrder: index }));
}

interface MenuStore {
  foods: FoodItem[];
  categories: Category[];
  filters: MenuFilters;
  selectedFood: FoodItem | null;
  drawerOpen: boolean;
  drawerMode: 'add' | 'edit' | 'view';
  deleteModalOpen: boolean;
  foodToDelete: FoodItem | null;
  categoryModalOpen: boolean;
  loading: boolean;
  dataLoaded: boolean;

  loadData: () => Promise<void>;
  setFoods: (foods: FoodItem[]) => void;
  setCategories: (categories: Category[]) => void;

  setSearch: (search: string) => void;
  toggleCategoryFilter: (category: string) => void;
  toggleAvailabilityFilter: (availability: Availability) => void;
  toggleHealthTagFilter: (tag: HealthTag) => void;
  clearFilters: () => void;

  openAddDrawer: () => void;
  openEditDrawer: (food: FoodItem) => void;
  openViewDrawer: (food: FoodItem) => void;
  closeDrawer: () => void;

  openDeleteModal: (food: FoodItem) => void;
  closeDeleteModal: () => void;

  openCategoryModal: () => void;
  closeCategoryModal: () => void;

  addCategory: (data: { name: string; slug: string; emoji: string; color: string; bgColor: string }, imageFile?: File) => Promise<void>;
  updateCategory: (id: string, data: Partial<Category>, imageFile?: File) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  reorderCategories: (items: { id: string; displayOrder: number }[]) => Promise<void>;

  addFood: (data: FoodItemFormData, imageFile?: File) => Promise<string>;
  updateFood: (id: string, data: FoodItemFormData, imageFile?: File) => Promise<void>;
  reloadFoods: () => Promise<void>;
  deleteFood: (id: string) => Promise<void>;
  duplicateFood: (food: FoodItem) => Promise<void>;
  archiveFood: (id: string) => Promise<void>;
  toggleFeatured: (id: string) => Promise<void>;
  toggleAvailability: (id: string) => Promise<void>;
  moveFood: (id: string, direction: 'up' | 'down') => Promise<void>;
  exportMenuCsv: () => Promise<number>;
  importMenuCsv: (file: File) => Promise<{ created: number; updated: number; skipped: number }>;

  getFilteredFoods: () => FoodItem[];
  getCategoryById: (id: string) => Category | undefined;
  getCategoryByName: (name: string) => Category | undefined;
  getStats: () => { total: number; available: number; outOfStock: number; categories: number; avgPrice: number };
}

const initialFilters: MenuFilters = {
  search: '',
  category: [],
  availability: [],
  healthTags: [],
};

export const useMenuStore = create<MenuStore>((set, get) => ({
  foods: [],
  categories: [],
  filters: { ...initialFilters },
  selectedFood: null,
  drawerOpen: false,
  drawerMode: 'add',
  deleteModalOpen: false,
  foodToDelete: null,
  categoryModalOpen: false,
  loading: false,
  dataLoaded: false,

  loadData: async () => {
    if (get().dataLoaded) return;
    set({ loading: true });
    try {
      const [catRes, prodRes] = await Promise.allSettled([
        categoryApi.list({ limit: 100, sort: 'displayOrder', order: 'asc', status: 'active' }),
        foodItemApi.list({ limit: 200, sort: 'sort_order' }),
      ]);

      const categories = catRes.status === 'fulfilled'
        ? (catRes.value.data?.items || []).map(mapApiCategoryToCategory)
        : [];
      let foods = prodRes.status === 'fulfilled'
        ? (prodRes.value.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, categories))
        : [];

      if (foodSortOrdersNeedRepair(foods)) {
        foods = await persistFoodDisplayOrder(foods);
      }

      set({ categories, foods, dataLoaded: true, loading: false });
    } catch (error) {
      console.error('Failed to load menu data:', error);
      set({ loading: false });
    }
  },

  setFoods: (foods) => set({ foods }),
  setCategories: (categories) => set({ categories }),

  setSearch: (search) => set((state) => ({ filters: { ...state.filters, search } })),

  toggleCategoryFilter: (category) => set((state) => {
    const exists = state.filters.category.includes(category);
    return {
      filters: {
        ...state.filters,
        category: exists ? state.filters.category.filter((c) => c !== category) : [...state.filters.category, category],
      },
    };
  }),

  toggleAvailabilityFilter: (availability) => set((state) => {
    const exists = state.filters.availability.includes(availability);
    return {
      filters: {
        ...state.filters,
        availability: exists ? state.filters.availability.filter((a) => a !== availability) : [...state.filters.availability, availability],
      },
    };
  }),

  toggleHealthTagFilter: (tag) => set((state) => {
    const exists = state.filters.healthTags.includes(tag);
    return {
      filters: {
        ...state.filters,
        healthTags: exists ? state.filters.healthTags.filter((t) => t !== tag) : [...state.filters.healthTags, tag],
      },
    };
  }),

  clearFilters: () => set({ filters: { ...initialFilters } }),

  openAddDrawer: () => set({ drawerOpen: true, drawerMode: 'add', selectedFood: null }),
  openEditDrawer: (food) => set({ drawerOpen: true, drawerMode: 'edit', selectedFood: food }),
  openViewDrawer: (food) => set({ drawerOpen: true, drawerMode: 'view', selectedFood: food }),
  closeDrawer: () => set({ drawerOpen: false, selectedFood: null }),

  openDeleteModal: (food) => set({ deleteModalOpen: true, foodToDelete: food }),
  closeDeleteModal: () => set({ deleteModalOpen: false, foodToDelete: null }),

  openCategoryModal: () => set({ categoryModalOpen: true }),
  closeCategoryModal: () => set({ categoryModalOpen: false }),

  addCategory: async (data, imageFile) => {
    try {
      const formData = new FormData();
      formData.append('name', data.name);
      if (imageFile) formData.append('image', imageFile);
      await categoryApi.create(formData);
      // Reload categories
      const catRes = await categoryApi.list({ limit: 100, sort: 'displayOrder', order: 'asc' });
      const categories = (catRes.data?.items || []).map(mapApiCategoryToCategory);
      set({ categories });
    } catch (error) {
      console.error('Failed to create category:', error);
      throw error;
    }
  },

  updateCategory: async (id, data, imageFile) => {
    try {
      const formData = new FormData();
      if (data.name) formData.append('name', data.name);
      if (imageFile) formData.append('image', imageFile);
      await categoryApi.update(id, formData);
      const catRes = await categoryApi.list({ limit: 100, sort: 'displayOrder', order: 'asc' });
      const categories = (catRes.data?.items || []).map(mapApiCategoryToCategory);
      set({ categories });
    } catch (error) {
      console.error('Failed to update category:', error);
      throw error;
    }
  },

  deleteCategory: async (id) => {
    try {
      await categoryApi.remove(id);
      const catRes = await categoryApi.list({ limit: 100, sort: 'displayOrder', order: 'asc' });
      const categories = (catRes.data?.items || []).map(mapApiCategoryToCategory);
      set({ categories });
    } catch (error) {
      console.error('Failed to delete category:', error);
      throw error;
    }
  },

  reorderCategories: async (items) => {
    const previous = get().categories;
    const orderMap = new Map(items.map((item) => [item.id, item.displayOrder]));
    const categories = [...get().categories]
      .map((category) => ({
        ...category,
        sortOrder: orderMap.get(category.id) ?? category.sortOrder,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt);
    set({ categories });
    try {
      await categoryApi.reorder(items);
    } catch (error) {
      set({ categories: previous });
      console.error('Failed to reorder categories:', error);
      throw error;
    }
  },

  addFood: async (data, imageFile) => {
    try {
      const activeVariants = (data.variants ?? []).filter((variant) => variant.name.trim());
      const basePrice =
        activeVariants.length > 0
          ? (activeVariants.find((variant) => variant.isDefault)?.price ?? activeVariants[0].price)
          : data.price;
      const dto: Record<string, unknown> = {
        name: data.name,
        description: data.description,
        shortDescription: data.shortDescription,
        categoryId: get().categories.find(c => c.name === data.category || c.slug === data.category)?.id || '',
        basePrice,
        discountPrice:
          activeVariants.length > 0 ? null : normalizeDiscountPriceForSave(basePrice, data.discountPrice),
        variants: activeVariants.map((variant, index) => ({
          name: variant.name.trim(),
          price: variant.price,
          isDefault: variant.isDefault,
          isAvailable: variant.isAvailable,
          sortOrder: variant.sortOrder ?? index,
        })),
        preparationTime: data.preparationTime,
        foodType: data.foodType,
        isVeg: data.foodType === 'VEG',
        isFeatured: data.isFeatured,
        customerLabels: customerLabelsToApi(data.customerLabels),
        healthTags: healthTagsToApi(data.healthTags),
        isAvailable: data.availability === 'available',
        calories: parseNutritionValue(data.calories),
        protein: parseNutritionValue(data.protein),
        carbs: parseNutritionValue(data.carbs),
        fats: parseNutritionValue(data.fats),
        fiber: parseNutritionValue(data.fiber),
        servingSize: data.servingSize,
        sortOrder: data.sortOrder ?? sortFoodsByDisplayOrder(get().foods).length,
      };
      const payload: Record<string, unknown> | FormData = imageFile
        ? toFormData(dto, imageFile)
        : dto;
      const productRes = await foodItemApi.create(payload);
      const createdId = productRes.data?.data?.id || '';
      // Reload data
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      const foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      set({ foods, drawerOpen: false, selectedFood: null });
      return createdId;
    } catch (error) {
      console.error('Failed to create food:', error);
      throw error;
    }
  },

  updateFood: async (id, data, imageFile) => {
    try {
      const activeVariants = (data.variants ?? []).filter((variant) => variant.name.trim());
      const basePrice =
        activeVariants.length > 0
          ? (activeVariants.find((variant) => variant.isDefault)?.price ?? activeVariants[0].price)
          : data.price;
      const dto: Record<string, unknown> = {
        name: data.name,
        description: data.description,
        shortDescription: data.shortDescription,
        categoryId: get().categories.find(c => c.name === data.category || c.slug === data.category)?.id,
        basePrice,
        discountPrice:
          activeVariants.length > 0 ? null : normalizeDiscountPriceForSave(basePrice, data.discountPrice),
        variants: activeVariants.map((variant, index) => ({
          id: variant.id,
          name: variant.name.trim(),
          price: variant.price,
          isDefault: variant.isDefault,
          isAvailable: variant.isAvailable,
          sortOrder: variant.sortOrder ?? index,
        })),
        preparationTime: data.preparationTime,
        foodType: data.foodType,
        isVeg: data.foodType === 'VEG',
        isFeatured: data.isFeatured,
        customerLabels: customerLabelsToApi(data.customerLabels),
        healthTags: healthTagsToApi(data.healthTags),
        isAvailable: data.availability === 'available',
        calories: parseNutritionValue(data.calories),
        protein: parseNutritionValue(data.protein),
        carbs: parseNutritionValue(data.carbs),
        fats: parseNutritionValue(data.fats),
        fiber: parseNutritionValue(data.fiber),
        servingSize: data.servingSize,
        sortOrder: data.sortOrder,
      };
      const payload: Record<string, unknown> | FormData = imageFile
        ? toFormData(dto, imageFile)
        : dto;
      await foodItemApi.update(id, payload);
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      const foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      set({ foods, drawerOpen: false, selectedFood: null });
    } catch (error) {
      console.error('Failed to update food:', error);
      throw error;
    }
  },

  reloadFoods: async () => {
    try {
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      let foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      if (foodSortOrdersNeedRepair(foods)) {
        foods = await persistFoodDisplayOrder(foods);
      }
      set({ foods });
    } catch (error) {
      console.error('Failed to reload foods:', error);
    }
  },

  exportMenuCsv: async () => {
    const categories = get().categories;
    const items = await foodItemApi.listAll({ sort: 'sort_order' });
    const csv = buildMenuExportCsv(items, categories);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`menu-export-${stamp}.csv`, csv);
    return items.length;
  },

  importMenuCsv: async (file) => {
    const text = await file.text();
    const rows = parseMenuImportCsv(text);
    if (rows.length === 0) {
      throw new Error('No valid rows found in CSV');
    }

    const categories = get().categories.length
      ? get().categories
      : (await categoryApi.list({ limit: 100, sort: 'displayOrder', order: 'asc', status: 'active' }))
          .data?.items?.map(mapApiCategoryToCategory) ?? [];

    const existing = await foodItemApi.listAll({ sort: 'sort_order' });
    const byId = new Map(existing.map((item) => [item.id, item]));
    const bySlug = new Map(existing.map((item) => [item.slug.toLowerCase(), item]));

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of rows) {
      const categoryId = resolveCategoryId(categories, row.categorySlug, row.categoryName);
      if (!categoryId) {
        skipped += 1;
        continue;
      }

      const payload = importRowToPayload(row, categoryId);
      const match =
        (row.id && byId.get(row.id)) ||
        (row.slug && bySlug.get(row.slug.toLowerCase())) ||
        undefined;

      try {
        if (match) {
          await foodItemApi.update(match.id, payload);
          updated += 1;
        } else {
          await foodItemApi.create(payload);
          created += 1;
        }
      } catch {
        skipped += 1;
      }
    }

    const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
    const foods = (prodRes.data?.items || []).map((p) => mapApiFoodItemToFoodItem(p, categories));
    set({ foods, categories, dataLoaded: true });
    return { created, updated, skipped };
  },

  deleteFood: async (id) => {
    try {
      await foodItemApi.remove(id);
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      const foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      set({ foods, deleteModalOpen: false, foodToDelete: null });
    } catch (error) {
      console.error('Failed to delete food:', error);
      throw error;
    }
  },

  duplicateFood: async (food) => {
    try {
      await foodItemApi.duplicate(food.id);
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      const foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      set({ foods });
    } catch (error) {
      console.error('Failed to duplicate food:', error);
      throw error;
    }
  },

  archiveFood: async (id) => {
    try {
      await foodItemApi.updateAvailability(id, false);
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      const foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      set({ foods });
    } catch (error) {
      console.error('Failed to archive food:', error);
    }
  },

  toggleFeatured: async (id) => {
    const food = get().foods.find(f => f.id === id);
    if (!food) return;
    try {
      await foodItemApi.updateFeatured(id, !food.isFeatured);
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      const foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      set({ foods });
    } catch (error) {
      console.error('Failed to toggle featured:', error);
    }
  },

  toggleAvailability: async (id) => {
    const food = get().foods.find(f => f.id === id);
    if (!food) return;
    const nextAvailable = food.availability !== 'available';
    const previousFoods = get().foods;
    set({
      foods: previousFoods.map((f) =>
        f.id === id
          ? {
              ...f,
              availability: nextAvailable ? 'available' : 'unavailable',
              displayOnWebsite: nextAvailable,
            }
          : f,
      ),
    });
    try {
      await foodItemApi.updateAvailability(id, nextAvailable);
      const prodRes = await foodItemApi.list({ limit: 200, sort: 'sort_order' });
      const foods = (prodRes.data?.items || []).map(p => mapApiFoodItemToFoodItem(p, get().categories));
      set({ foods });
    } catch (error) {
      console.error('Failed to toggle availability:', error);
      set({ foods: previousFoods });
      throw error;
    }
  },

  moveFood: async (id, direction) => {
    const sorted = sortFoodsByDisplayOrder(get().foods);
    const index = sorted.findIndex((f) => f.id === id);
    if (index === -1) return;

    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= sorted.length) return;

    [sorted[index], sorted[swapIndex]] = [sorted[swapIndex], sorted[index]];

    try {
      const foods = await persistFoodDisplayOrder(sorted);
      set({ foods });
    } catch (error) {
      console.error('Failed to reorder food:', error);
    }
  },

  getFilteredFoods: () => {
    const { foods, filters } = get();
    let filtered = [...foods];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      filtered = filtered.filter(
        (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
      );
    }
    if (filters.category.length > 0) {
      filtered = filtered.filter((f) => filters.category.includes(f.category));
    }
    if (filters.availability.length > 0) {
      filtered = filtered.filter((f) => filters.availability.includes(f.availability));
    }
    if (filters.healthTags.length > 0) {
      filtered = filtered.filter((f) => filters.healthTags.some((t) => f.healthTags.includes(t)));
    }

    return filtered;
  },

  getCategoryById: (id) => {
    return get().categories.find((c) => c.id === id);
  },

  getCategoryByName: (name) => {
    return get().categories.find((c) => c.name === name || c.slug === name);
  },

  getStats: () => {
    const { foods, categories } = get();
    const available = foods.filter((f) => f.availability === 'available');
    const avgPrice = available.length > 0 ? Math.round(available.reduce((s, f) => s + f.price, 0) / available.length) : 0;

    return {
      total: foods.length,
      available: available.length,
      outOfStock: foods.filter((f) => f.availability === 'out-of-stock').length,
      categories: categories.length,
      avgPrice,
    };
  },
}));
