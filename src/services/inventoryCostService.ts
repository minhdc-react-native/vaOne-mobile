import { useMutation } from '@tanstack/react-query';
import type { InventoryCostBody } from '@/screens/tools/inventoryCost/inventoryCostUtils';
import { api } from './api/client';

/**
 * Web: orderService.onInventoryCostCalculate — POST /api/app/inventory-cost/calculate.
 * Server nhận tác vụ và xử lý nền (web báo "Tác vụ đã được tiếp nhận...").
 */
export const inventoryCostService = {
  calculate: (body: InventoryCostBody) =>
    api.post<void>('/api/app/inventory-cost/calculate', body),
};

export const useInventoryCostCalculate = () =>
  useMutation({ mutationFn: inventoryCostService.calculate });
