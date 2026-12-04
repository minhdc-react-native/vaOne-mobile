import { CATEGORY_SCREENS } from './categories';
import { DOCUMENT_SCREENS } from './documents';
import { REPORT_SCREENS } from './reports';
import { TOOL_SCREENS } from './tools';

/** Tất cả màn dùng chung — stack phân hệ chỉ cần map mảng này */
export const SHARED_SCREENS = [
  ...DOCUMENT_SCREENS,
  ...CATEGORY_SCREENS,
  ...REPORT_SCREENS,
  ...TOOL_SCREENS,
];
