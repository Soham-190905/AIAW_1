import type { DashboardDto, ItemResponse } from '@event-portal/shared';
import { apiRequest } from '../../shared/api';

export async function fetchDashboard(): Promise<DashboardDto> {
  const response = await apiRequest<ItemResponse<DashboardDto>>({ url: '/dashboard' });
  return response.data.data;
}
