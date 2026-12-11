import { apiClient } from './http';
import type { ApiResponse } from '../types/api';

export type ExpenseScope = 'COMPANY' | 'BRANCH';
export type ExpenseStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PAID';

export interface ExpenseCategory {
  id: string;
  code: string;
  name: string;
  scope: ExpenseScope;
}

export interface Expense {
  id: string;
  scope: ExpenseScope;
  branchId: string | null;
  categoryId: string;
  title: string;
  description?: string | null;
  amount: number;
  expenseDate: string;
  vendorName?: string | null;
  invoiceRef?: string | null;
  receiptUrl?: string | null;
  status: ExpenseStatus;
  notes?: string | null;
  category: ExpenseCategory;
  branch?: { id: string; name: string; code: string; ownershipModel?: string } | null;
  createdBy?: { id: string; name: string | null; email: string };
}

export interface ExpenseListData {
  items: Expense[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: { totalAmount: number };
}

export const financeExpenseApi = {
  hq: {
    categories: (scope?: ExpenseScope) =>
      apiClient.get<ApiResponse<ExpenseCategory[]>>('/admin/finance/expenses/categories', {
        params: scope ? { scope } : undefined,
      }),
    list: (params?: Record<string, string | number | undefined>) =>
      apiClient.get<ApiResponse<ExpenseListData>>('/admin/finance/expenses', { params }),
    create: (body: Record<string, unknown>) =>
      apiClient.post<ApiResponse<Expense>>('/admin/finance/expenses', body),
    updateStatus: (id: string, body: { status: ExpenseStatus; notes?: string }) =>
      apiClient.patch<ApiResponse<Expense>>(`/admin/finance/expenses/${id}/status`, body),
  },
  branch: {
    categories: () =>
      apiClient.get<ApiResponse<ExpenseCategory[]>>('/admin/branch/finance/expenses/categories'),
    list: (params?: Record<string, string | number | undefined>) =>
      apiClient.get<ApiResponse<ExpenseListData>>('/admin/branch/finance/expenses', { params }),
    create: (body: Record<string, unknown>) =>
      apiClient.post<ApiResponse<Expense>>('/admin/branch/finance/expenses', body),
    submit: (id: string) =>
      apiClient.patch<ApiResponse<Expense>>(`/admin/branch/finance/expenses/${id}/submit`),
  },
};