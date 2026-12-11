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
  vendorId?: string | null;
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

export type BranchPayoutStatus = 'PENDING' | 'PAID' | 'CANCELLED';

export interface BranchPayout {
  id: string;
  branchId: string;
  periodStart: string;
  periodEnd: string;
  revenue: number;
  branchExpenses: number;
  deductions: number;
  netAmount: number;
  status: BranchPayoutStatus;
  notes?: string | null;
  paymentRef?: string | null;
  paidAt?: string | null;
  branch?: {
    id: string;
    name: string;
    code: string;
    ownershipModel: string;
    franchiseOwnerName?: string | null;
    franchiseOwnerEmail?: string | null;
  };
}

export interface BranchPayoutListData {
  items: BranchPayout[];
  total: number;
  page: number;
  limit: number;
}

export interface BranchPayoutAnalytics {
  branch: {
    id: string;
    name: string;
    code: string;
    ownershipModel: string;
    franchiseOwnerName?: string | null;
    franchiseOwnerPhone?: string | null;
    franchiseOwnerEmail?: string | null;
  };
  franchisePayoutsEnabled: boolean;
  currentPeriod: (FinancePlReport & FranchisePayoutBreakdown & { estimatedNet?: number }) | null;
  payouts: {
    pendingTotal: number;
    paidTotalYtd: number;
    recent: BranchPayout[];
  };
}

export interface FranchisePayoutBreakdown {
  from: string;
  to: string;
  branchId: string;
  model: string;
  revenue: number;
  branchExpenses: number;
  royaltyAmount: number;
  technologyFeeAmount: number;
  marketingAmount: number;
  marketingAmountInfo?: string;
  totalDeductions: number;
  splittableNet: number;
  partnerShareAmount: number;
  companyShareAmount: number;
  partnerPayout: number;
  orderCount: number;
}

export interface FinancePlReport {
  from: string;
  to: string;
  branchId: string | null;
  revenue: number;
  branchExpenses: number;
  companyExpenses: number;
  totalExpenses: number;
  grossProfit: number;
  orderCount: number;
  currency: string;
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
    uploadReceipt: (id: string, file: File) => {
      const form = new FormData();
      form.append('file', file);
      return apiClient.post<ApiResponse<Expense>>(`/admin/finance/expenses/${id}/receipt`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    profitAndLoss: (params: { from: string; to: string; branchId?: string }) =>
      apiClient.get<ApiResponse<FinancePlReport>>('/admin/finance/pl', { params }),
    listTransfers: () =>
      apiClient.get<ApiResponse<unknown[]>>('/admin/finance/stock-transfers'),
    completeTransfer: (id: string) =>
      apiClient.patch<ApiResponse<unknown>>(`/admin/finance/stock-transfers/${id}/complete`),
    cancelTransfer: (id: string) =>
      apiClient.patch<ApiResponse<unknown>>(`/admin/finance/stock-transfers/${id}/cancel`),
    createTransfer: (body: Record<string, unknown>) =>
      apiClient.post<ApiResponse<unknown>>('/admin/finance/stock-transfers', body),
    previewPayout: (params: { from: string; to: string; branchId: string }) =>
      apiClient.get<ApiResponse<FranchisePayoutBreakdown>>(
        '/admin/finance/payouts/preview',
        { params },
      ),
    listPayouts: (params?: Record<string, string | number | undefined>) =>
      apiClient.get<ApiResponse<BranchPayoutListData>>('/admin/finance/payouts', { params }),
    createPayout: (body: {
      branchId: string;
      periodStart: string;
      periodEnd: string;
      deductions?: number;
      notes?: string;
    }) => apiClient.post<ApiResponse<BranchPayout>>('/admin/finance/payouts', body),
    markPayoutPaid: (id: string, body?: { paymentRef?: string }) =>
      apiClient.patch<ApiResponse<BranchPayout>>(`/admin/finance/payouts/${id}/paid`, body),
    cancelPayout: (id: string) =>
      apiClient.patch<ApiResponse<BranchPayout>>(`/admin/finance/payouts/${id}/cancel`),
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
    uploadReceipt: (id: string, file: File) => {
      const form = new FormData();
      form.append('file', file);
      return apiClient.post<ApiResponse<Expense>>(
        `/admin/branch/finance/expenses/${id}/receipt`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
    },
    profitAndLoss: (params: { from: string; to: string }) =>
      apiClient.get<ApiResponse<FinancePlReport>>('/admin/branch/finance/expenses/pl', {
        params,
      }),
    payoutAnalytics: () =>
      apiClient.get<ApiResponse<BranchPayoutAnalytics>>('/admin/branch/finance/payouts/analytics'),
    listPayouts: (params?: Record<string, string | number | undefined>) =>
      apiClient.get<ApiResponse<BranchPayoutListData>>('/admin/branch/finance/payouts', {
        params,
      }),
  },
};