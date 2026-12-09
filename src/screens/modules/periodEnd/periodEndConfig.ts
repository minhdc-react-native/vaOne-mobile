import type { ModuleHomeConfig } from '@/components/module/ModuleHomeScreen';
import { moduleReports } from '@/screens/reports';

/**
 * Phân hệ: Công tác cuối kỳ. Nghiệp vụ chưa làm trên mobile (sơ đồ luồng để trống):
 * màn tổng quan hiện tạm báo cáo của phân hệ.
 */
export const PERIOD_END_HOME: ModuleHomeConfig = {
  flowTitleKey: 'menu.periodEnd',
  flow: [],
  reports: moduleReports('periodEnd'),
  categories: [],
};
