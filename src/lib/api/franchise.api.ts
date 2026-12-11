import { apiClient } from './http';
import type { ApiResponse } from '../types/api';
import type { BranchOwnershipModel } from './master-data/branches.api';

export type FranchiseMarketingRule = 'PERCENT_OF_SALES' | 'ACTUAL_EXPENSES';

export interface FranchiseInvestmentLine {
  id?: string;
  label: string;
  amount: number;
  sortOrder?: number;
}

export interface FranchiseModelTemplate {
  id: string;
  model: BranchOwnershipModel;
  franchiseFee: number;
  securityDeposit: number;
  royaltyPercent: number;
  technologyFeeMonthly: number;
  technologyFeeIncluded: boolean;
  marketingRule: FranchiseMarketingRule;
  marketingPercent: number;
  partnerProfitSharePercent: number;
  companyProfitSharePercent: number;
  agreementYears: number;
  spaceMinSqFt: number;
  spaceMaxSqFt: number;
  investmentLines: FranchiseInvestmentLine[];
}

export interface BranchFranchiseAgreement {
  id: string;
  branchId: string;
  model: BranchOwnershipModel;
  status: string;
  effectiveFrom: string;
  agreementEnd?: string | null;
  investmentSnapshot: FranchiseInvestmentLine[];
}

export const franchiseApi = {
  listTemplates: () =>
    apiClient.get<ApiResponse<FranchiseModelTemplate[]>>('/admin/finance/franchise/templates'),
  updateTemplate: (model: BranchOwnershipModel, body: Record<string, unknown>) =>
    apiClient.patch<ApiResponse<FranchiseModelTemplate>>(
      `/admin/finance/franchise/templates/${model}`,
      body,
    ),
  listAgreements: (branchId?: string) =>
    apiClient.get<ApiResponse<BranchFranchiseAgreement[]>>('/admin/finance/franchise/agreements', {
      params: branchId ? { branchId } : undefined,
    }),
  getBranchAgreement: (branchId: string) =>
    apiClient.get<ApiResponse<BranchFranchiseAgreement | null>>(
      `/admin/finance/franchise/branches/${branchId}/agreement`,
    ),
  activateAgreement: (branchId: string, body: { effectiveFrom: string; agreementYears?: number }) =>
    apiClient.post<ApiResponse<BranchFranchiseAgreement>>(
      `/admin/finance/franchise/branches/${branchId}/agreement/activate`,
      body,
    ),
};