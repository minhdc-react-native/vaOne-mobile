import type { ModuleHomeConfig } from '@/components/module/ModuleHomeScreen';
import { moduleReports } from '@/screens/reports';

/**
 * Phân hệ: Giá thành. Nghiệp vụ chưa làm trên mobile (sơ đồ luồng để trống):
 * màn tổng quan hiện tạm báo cáo của phân hệ.
 */
export const COSTING_HOME: ModuleHomeConfig = {
  flowTitleKey: 'menu.costing',
  flow: [],
  reports: moduleReports('costing'),
  categories: [],
};
