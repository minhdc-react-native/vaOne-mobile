import type { ReportStackParamList } from '@/navigation/types';
import type { EntryRoute, SharedScreen } from '@/navigation/sharedScreens';
import CashBookReportScreen from './cashBook/CashBookReportScreen';

/**
 * Báo cáo dùng chung cho mọi phân hệ.
 * Thêm báo cáo mới: tạo `screens/reports/<tên>/`, thêm route vào
 * `ReportStackParamList`, rồi khai báo 1 dòng ở đây — mọi stack phân hệ tự có.
 */
export const REPORT_SCREENS: SharedScreen<keyof ReportStackParamList>[] = [
  {
    name: 'CashBookReport',
    component: CashBookReportScreen,
    options: t => ({ title: t('reports.titles.cash-book-report') }),
  },
];

/** Mã báo cáo (giống web: REPORT_KEY) -> route trên mobile. Không có = chưa làm */
export const REPORT_ROUTES: Partial<
  Record<string, EntryRoute<ReportStackParamList>>
> = {
  'cash-book-report': 'CashBookReport',
};
