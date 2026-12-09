/**
 * Khung báo cáo dùng chung — bám theo web vaOnline2026:
 * src/features/reports/link-reports.tsx (IReportConfig), useReport.tsx.
 *
 * Web vẽ mỗi báo cáo thành bảng nhiều cột; mobile vẽ mỗi dòng thành 1 thẻ:
 * - Báo cáo TỔNG HỢP (`kind: 'summary'`): chạm dòng -> bảng chi tiết dòng +
 *   danh sách báo cáo chi tiết mở được (web: action.getMenu / onClick).
 * - Báo cáo CHI TIẾT (`kind: 'detail'`): chạm dòng -> mở chứng từ gốc
 *   (web: editVoucher theo voucherCode + voucherOrderId).
 */
import type { SelectItem } from '@/components/common';
import type { NumberFormatType } from '@/utils/numberFormat';
import type { TimeRangeKey } from '@/utils/timeRange';

export type Row = Record<string, any>;

/** Giá trị bộ lọc: kỳ (mã TimeRange), danh mục đã chọn, lựa chọn tĩnh, bật/tắt, năm */
export type FilterValue =
  | string
  | number
  | boolean
  | SelectItem[]
  | null
  | undefined;
export type FilterValues = Record<string, FilterValue>;

/** Nguồn dữ liệu cho ô chọn danh mục (tìm trên server + tải thêm) */
export interface LookupSource {
  /** Khóa cache react-query */
  id: string;
  fetchPage: (
    search: string,
    start: number,
  ) => Promise<{ total: number; data: SelectItem[] }>;
}

/** 1 lựa chọn của ô `select`; nhãn = t(labelKey, labelParams) */
export interface SelectOption {
  value: string | number;
  labelKey: string;
  labelParams?: Record<string, string | number>;
}

/** Lựa chọn lấy từ server, nối sau `options` cố định (VD bậc tài khoản) */
export interface OptionSource {
  /** Khóa cache react-query (tự thêm orgUnitId) */
  id: string;
  fetch: () => Promise<SelectOption[]>;
}

export type FilterField =
  /** Kỳ báo cáo -> lưu mã kỳ (this_month, q1...), tự suy ra from/to */
  | { key: string; kind: 'period'; forMonth?: boolean; labelKey?: undefined }
  | {
      key: string;
      kind: 'lookup';
      labelKey: string;
      source: LookupSource;
      multiple?: boolean;
      required?: boolean;
      /** Ô trống khi mở báo cáo -> tự chọn mục đầu tiên (web: defaultExist) */
      defaultFirst?: boolean;
    }
  | {
      key: string;
      kind: 'select';
      labelKey: string;
      options: SelectOption[];
      loadOptions?: OptionSource;
      multiple?: boolean;
    }
  | { key: string; kind: 'toggle'; labelKey: string }
  | { key: string; kind: 'year'; labelKey: string };

/** Kiểu hiển thị 1 giá trị: số theo tham số hệ thống, ngày, chữ */
export type ValueFormat = NumberFormatType | 'date' | 'text';

export interface Metric {
  key: string;
  /** Key i18n; mặc định `reports.f.<key>` */
  label?: string;
  format?: ValueFormat;
  /** Lấy giá trị khác `row[key]` */
  get?: (r: Row) => unknown;
}

/** 1 cặp số trên lưới (VD Đầu kỳ: Nợ / Có, Nhập: SL / Tiền) */
export interface MetricPair {
  label: string;
  a: Metric;
  b: Metric;
}

/**
 * Loại dòng:
 * - detail: dòng phát sinh / đối tượng
 * - group: dòng nhóm (tài khoản cha, nhóm đối tượng...) — in đậm, nền nhạt
 * - summary: dòng đầu kỳ / cộng phát sinh / cuối kỳ của sổ — dải nổi bật
 * - total: dòng tổng cộng — dòng cuối cùng được ghim lên đầu làm thẻ tổng
 */
export type RowKind = 'detail' | 'group' | 'summary' | 'total';

export interface RowLayout {
  kind?: (r: Row) => RowKind;
  /** Trường ngày hiện ở dòng meta (VD ngày hạch toán) */
  date?: string;
  /** Số chứng từ hiện ở dòng meta */
  voucherNo?: (r: Row) => string | null | undefined;
  title: (r: Row) => string | null | undefined;
  subtitle?: (r: Row) => string | null | undefined;
  /** Số chính bên phải: hiện mọi số khác 0 kèm nhãn (VD Nợ / Có) */
  primary?: Metric[];
  /** Số dư bên phải dưới số chính: số khác 0 đầu tiên */
  balance?: Metric[];
  /** Lưới cặp số (báo cáo cân đối) */
  pairs?: MetricPair[];
  /** Nhãn 2 dòng của lưới cặp số (key i18n), VD ['reports.f.debit', 'reports.f.credit'] */
  pairLegend?: [string, string];
  /** Số phụ dạng "nhãn: giá trị" (chỉ hiện số khác 0) */
  metrics?: Metric[];
  /** Thêm trường chỉ hiện trong bảng chi tiết dòng */
  details?: Metric[];
  /** Thụt lề theo cấp (dòng cây) */
  level?: (r: Row) => number;
}

/** Ngữ cảnh khi mở báo cáo chi tiết từ 1 dòng */
export interface DrillContext {
  /** Bộ lọc đang áp dụng */
  filter: FilterValues;
  /** `parameter` server trả về */
  parameter: Row;
}

export type DrillTarget =
  | {
      /** Mã báo cáo đích (REPORT_KEY của web) */
      report: string;
      visible?: (r: Row, ctx: DrillContext) => boolean;
      filter: (r: Row, ctx: DrillContext) => FilterValues;
    }
  | {
      /** Màn khác trong stack (VD thẻ tài sản) */
      route: string;
      labelKey: string;
      visible?: (r: Row, ctx: DrillContext) => boolean;
      params: (r: Row, ctx: DrillContext) => Record<string, unknown>;
    };

export interface ReportDef {
  /** Mã báo cáo của web (REPORT_KEY) — tên ở i18n `reports.titles.<id>` */
  id: string;
  kind: 'summary' | 'detail';
  /** Đường dẫn sau `/api/app/report/` */
  endpoint: string;
  filters: FilterField[];
  defaults?: FilterValues;
  /** Dựng `parameter` gửi server (web: getParam / service.getReport) */
  param: (f: FilterValues) => unknown | Promise<unknown>;
  /** Chuẩn hóa dòng (web: normalize*Response) */
  normalize?: (rows: Row[], parameter: Row) => Row[];
  row: RowLayout;
  drill?: DrillTarget[];
  /**
   * Server không trả dòng tổng -> app cộng các trường này trên dòng chi tiết
   * (web: prepareData của các báo cáo tổng hợp tự thêm dòng "Tổng cộng")
   */
  totals?: string[];
  /** Tự dựng dòng tổng (thay `totals`) khi server không trả dòng tổng */
  summarize?: (rows: Row[]) => Row | null;
  /** Bố cục riêng cho thẻ tổng (mặc định dùng `row`) */
  totalRow?: RowLayout;
}

export type { TimeRangeKey };
