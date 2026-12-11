import { apiClient } from '../http';

export interface State {
  id: string;
  name: string;
  code: string;
  country: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStateDTO {
  name: string;
  code: string;
  country?: string;
  isActive?: boolean;
}

export interface UpdateStateDTO {
  name?: string;
  code?: string;
  country?: string;
  isActive?: boolean;
}

export interface StateFilters {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export const statesApi = {
  list: (params?: StateFilters) =>
    apiClient.get<ApiResponse<PaginatedResponse<State>>>('/admin/states', { params }),

  getAllActive: () =>
    apiClient.get<ApiResponse<State[]>>('/admin/states/active'),

  getById: (id: string) =>
    apiClient.get<ApiResponse<State>>(`/admin/states/${id}`),

  create: (data: CreateStateDTO) =>
    apiClient.post<ApiResponse<State>>('/admin/states', data),

  update: (id: string, data: UpdateStateDTO) =>
    apiClient.patch<ApiResponse<State>>(`/admin/states/${id}`, data),

  archive: (id: string) =>
    apiClient.patch<ApiResponse<State>>(`/admin/states/${id}/archive`),
};