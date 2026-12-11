import { apiClient } from './http';
import type { ApiResponse } from '../types/api';
import type { ExpenseScope } from './finance-expense.api';

export interface Vendor {
  id: string;
  name: string;
  code: string | null;
  scope: ExpenseScope;
  branchId: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  address: string | null;
  notes: string | null;
  isActive: boolean;
  expenseCount?: number;
  branch?: { id: string; name: string; code: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface VendorListData {
  items: Vendor[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateVendorDTO {
  name: string;
  code?: string;
  scope: ExpenseScope;
  branchId?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  address?: string;
  notes?: string;
}

export type UpdateVendorDTO = Partial<CreateVendorDTO> & { isActive?: boolean };

export const vendorsApi = {
  hq: {
    list: (params?: Record<string, string | number | boolean | undefined>) =>
      apiClient.get<ApiResponse<VendorListData>>('/admin/finance/vendors', { params }),
    active: (params: { scope: ExpenseScope; branchId?: string }) =>
      apiClient.get<ApiResponse<Pick<Vendor, 'id' | 'name' | 'code' | 'scope' | 'gstin'>[]>>(
        '/admin/finance/vendors/active',
        { params },
      ),
    create: (body: CreateVendorDTO) =>
      apiClient.post<ApiResponse<Vendor>>('/admin/finance/vendors', body),
    update: (id: string, body: UpdateVendorDTO) =>
      apiClient.patch<ApiResponse<Vendor>>(`/admin/finance/vendors/${id}`, body),
    archive: (id: string) =>
      apiClient.patch<ApiResponse<Vendor>>(`/admin/finance/vendors/${id}/archive`),
  },
  branch: {
    list: (params?: Record<string, string | number | boolean | undefined>) =>
      apiClient.get<ApiResponse<VendorListData>>('/admin/branch/finance/vendors', { params }),
    active: () =>
      apiClient.get<ApiResponse<Pick<Vendor, 'id' | 'name' | 'code' | 'scope' | 'gstin'>[]>>(
        '/admin/branch/finance/vendors/active',
      ),
    create: (body: Omit<CreateVendorDTO, 'scope' | 'branchId'>) =>
      apiClient.post<ApiResponse<Vendor>>('/admin/branch/finance/vendors', {
        ...body,
        scope: 'BRANCH',
      }),
    update: (id: string, body: UpdateVendorDTO) =>
      apiClient.patch<ApiResponse<Vendor>>(`/admin/branch/finance/vendors/${id}`, body),
    archive: (id: string) =>
      apiClient.patch<ApiResponse<Vendor>>(`/admin/branch/finance/vendors/${id}/archive`),
  },
};