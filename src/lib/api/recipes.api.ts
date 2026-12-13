import { apiClient } from './http';
import type { ApiResponse } from '../types/api';

export interface RecipeLine {
  id?: string;
  inventoryItemId: string;
  quantity: number;
  sortOrder?: number;
  lineNotes?: string | null;
  inventoryItem?: { id: string; sku: string; name: string; unit: string };
}

export interface MenuRecipe {
  id: string;
  foodItemId: string;
  prepNotes?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  foodItem: {
    id: string;
    name: string;
    slug: string;
    sku: string | null;
    isAvailable: boolean;
    category?: { id: string; name: string };
  };
  lines: RecipeLine[];
}

export interface MenuRecipeListData {
  items: MenuRecipe[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const recipesApi = {
  hq: {
    list: (params?: Record<string, string | number | undefined>) =>
      apiClient.get<ApiResponse<MenuRecipeListData>>('/admin/menu/recipes', { params }),
    get: (id: string) =>
      apiClient.get<ApiResponse<MenuRecipe>>(`/admin/menu/recipes/${id}`),
    create: (body: {
      foodItemId: string;
      prepNotes?: string;
      lines: Omit<RecipeLine, 'id' | 'inventoryItem'>[];
    }) => apiClient.post<ApiResponse<MenuRecipe>>('/admin/menu/recipes', body),
    update: (
      id: string,
      body: {
        prepNotes?: string;
        isActive?: boolean;
        lines?: Omit<RecipeLine, 'id' | 'inventoryItem'>[];
      },
    ) => apiClient.patch<ApiResponse<MenuRecipe>>(`/admin/menu/recipes/${id}`, body),
    archive: (id: string) =>
      apiClient.patch<ApiResponse<MenuRecipe>>(`/admin/menu/recipes/${id}/archive`),
  },
  branch: {
    list: (params?: Record<string, string | number | undefined>) =>
      apiClient.get<ApiResponse<MenuRecipeListData>>('/admin/branch/menu/recipes', { params }),
    get: (id: string) =>
      apiClient.get<ApiResponse<MenuRecipe>>(`/admin/branch/menu/recipes/${id}`),
  },
};