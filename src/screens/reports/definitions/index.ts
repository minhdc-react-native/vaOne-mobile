import type { ReportDef } from '../engine/types';
import { BOOK_REPORTS } from './books';
import { GENERAL_REPORTS } from './general';
import { OPERATION_REPORTS } from './operations';

/** Báo cáo chạy bằng khung chung (màn `Report`), theo mã web */
export const REPORT_DEFS: Record<string, ReportDef> = Object.fromEntries(
  [...GENERAL_REPORTS, ...BOOK_REPORTS, ...OPERATION_REPORTS].map(d => [
    d.id,
    d,
  ]),
);
