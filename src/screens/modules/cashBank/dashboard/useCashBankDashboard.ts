import { useDashboardSnapshot } from '@/components/dashboard/useDashboardSnapshot';
import { SAMPLE_CASH_BANK_SOURCE } from './cashBankDashboardData';

/**
 * Snapshot dashboard Tiền mặt - tiền gửi + làm mới.
 * Hiện là dữ liệu mẫu (`isSample = true`); khi có API thay nguồn bằng
 * `GET /api/app/dashboard/cash-bank` + `POST .../refresh`.
 */
export const useCashBankDashboard = (year: number) => ({
  ...useDashboardSnapshot('cash-bank-dashboard', year, SAMPLE_CASH_BANK_SOURCE),
  isSample: true as const,
});
