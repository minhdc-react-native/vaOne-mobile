import type { ModuleHomeConfig } from '@/components/module/ModuleHomeScreen';
import { moduleReports } from '@/screens/reports';

/**
 * Phân hệ: Thuế. Nghiệp vụ chưa làm trên mobile (sơ đồ luồng để trống):
 * màn tổng quan hiện tạm báo cáo của phân hệ.
 */
export const TAX_HOME: ModuleHomeConfig = {
  flowTitleKey: 'menu.tax',
  flow: [],
  reports: moduleReports('tax'),
  categories: [],
};
