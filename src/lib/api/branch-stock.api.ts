import { apiClient } from './http';
import type { ApiResponse } from '../types/api';

export type StockMovementType =
  | 'PURCHASE'
  | 'USAGE'
  | 'ADJUSTMENT'
  | 'WASTAGE'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  unit: string;
  reorderLevel: number;
  description?: string | null;
}

export interface BranchStockRow {
  inventoryItemId: string;
  sku: string;
  name: string;
  unit: string;
  reorderLevel: number;
  quantityOnHand: number;
  lowStock: boolean;
  balanceId: string | null;
  updatedAt: string | null;
}

export const branchStockApi = {
  listMasterItems: () =>
    apiClient.get<ApiResponse<InventoryItem[]>>('/admin/inventory/items'),
  createMasterItem: (body: {
    sku: string;
    name: string;
    unit: string;
    description?: string;
    reorderLevel?: number;
  }) => apiClient.post<ApiResponse<InventoryItem>>('/admin/inventory/items', body),
  branchStock: () =>
    apiClient.get<ApiResponse<BranchStockRow[]>>('/admin/branch/inventory/stock'),
  adjust: (body: {
    inventoryItemId: string;
    type: StockMovementType;
    quantity: number;
    notes?: string;
    reference?: string;
  }) => apiClient.post<ApiResponse<unknown>>('/admin/branch/inventory/stock/adjust', body),
  movements: (params?: { page?: number; inventoryItemId?: string }) =>
    apiClient.get<ApiResponse<{ items: unknown[]; total: number }>>(
      '/admin/branch/inventory/stock/movements',
      { params },
    ),
};