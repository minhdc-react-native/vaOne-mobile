import type { ModuleHomeConfig } from '@/components/module/ModuleHomeScreen';
import { moduleReports } from '@/screens/reports';

/**
 * Phân hệ: Quản lý hóa đơn. Nghiệp vụ chưa làm trên mobile (sơ đồ luồng để trống):
 * màn tổng quan hiện tạm báo cáo của phân hệ.
 */
export const INVOICE_HOME: ModuleHomeConfig = {
  flowTitleKey: 'menu.invoice',
  flow: [],
  reports: moduleReports('invoice'),
  categories: [],
};
