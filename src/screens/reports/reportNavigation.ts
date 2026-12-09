import type { FilterValues } from './engine/types';
import { REPORT_DEFS } from './definitions';

export interface ReportTarget {
  name: string;
  params: Record<string, unknown>;
}

/** Màn + tham số để mở 1 báo cáo theo mã web; chưa làm -> null */
export const reportRoute = (
  id: string,
  filter?: FilterValues,
): ReportTarget | null => {
  return REPORT_DEFS[id] ? { name: 'Report', params: { id, filter } } : null;
};

export const isReportAvailable = (id: string) => !!reportRoute(id);

/** Tổng hợp / chi tiết */
export const reportKind = (id: string): 'summary' | 'detail' =>
  REPORT_DEFS[id]?.kind ?? 'detail';
