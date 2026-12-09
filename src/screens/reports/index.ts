import type { ReportStackParamList } from '@/navigation/types';
import type { SharedScreen } from '@/navigation/sharedScreens';
import React from 'react';
import ReportScreen from './engine/ReportScreen';
import { FavoriteButton } from './engine/FavoriteButton';

/**
 * Báo cáo dùng chung cho mọi phân hệ: mỗi báo cáo khai báo 1 `ReportDef`
 * trong `definitions/`, hiển thị bằng màn `Report` dùng chung.
 * Mở báo cáo theo mã web: `reportRoute(id, filter)`.
 */
export const REPORT_SCREENS: SharedScreen<keyof ReportStackParamList>[] = [
  {
    name: 'Report',
    component: ReportScreen,
    options: (t, params) => ({
      title: t(`reports.titles.${params?.id}`),
      headerRight: () =>
        React.createElement(FavoriteButton, { id: params?.id ?? '' }),
    }),
  },
];

export { reportRoute, isReportAvailable } from './reportNavigation';
export { moduleReports } from './moduleReports';
export type { ModuleReportLink, ReportModule } from './moduleReports';
