import type { FilterCondition } from '@/types/voucher';

/**
 * Bản ghi danh mục chung (web: api/types/categories/*.types.ts — mọi danh mục
 * đều kế thừa IBaseTable: id, isActive, userNewCode, dateNew...).
 * Danh mục dạng cây trả con trong `children`.
 */
export interface CategoryItem {
  id: string;
  code?: string | null;
  name?: string | null;
  isActive?: boolean;
  parentId?: string | null;
  children?: CategoryItem[] | null;
  [key: string]: unknown;
}

/** Danh sách phân trang (POST /api/app/<endpoint>/pages) */
export interface CategoryPage {
  total: number;
  data: CategoryItem[];
}

/**
 * Cách hiển thị 1 giá trị:
 * - text / date / bool (Có/Không)
 * - kiểu số theo tham số tenant (`useNumberFormat().fmt`)
 * - `{ enum }`: giá trị -> key i18n `<enum>.<giá trị>`
 */
export type CategoryFieldFormat =
  | 'text'
  | 'date'
  | 'bool'
  | 'exchange'
  | 'price'
  | 'quantity'
  | 'ratio'
  | { enum: string };

export interface CategoryField {
  /** Tên thuộc tính trên bản ghi trả về từ server */
  key: string;
  /** Key i18n của nhãn, mặc định `categories.fields.<key>` */
  label?: string;
  format?: CategoryFieldFormat;
}

/** Nhãn nhỏ trên dòng danh sách. Kiểu bool: chỉ hiện nhãn khi giá trị = true */
export interface CategoryTag extends CategoryField {
  /** Hiện "Nhãn: giá trị" thay vì chỉ giá trị */
  showLabel?: boolean;
}

export type CategoryStatusFilter = 'all' | 'active' | 'inactive';

export interface CategoryConfig {
  /** Mã danh mục giống web (id trong <module>-config.ts) */
  id: string;
  /** tree: POST /tree (lấy hết, lọc tại máy); page: POST /pages (tìm + tải thêm trên server) */
  kind: 'tree' | 'page';
  /** Đoạn đường dẫn API: /api/app/<endpoint> */
  endpoint: string;
  permission: { view: string; delete: string };
  /** Điều kiện lọc cố định (VD: partner chỉ lấy khách hàng) */
  filters?: FilterCondition[];
  /**
   * Trường chứa id ảnh (web lưu "id1;id2", VD product.imageFiles, bank.logoUrl):
   * dòng danh sách hiện ảnh đầu, màn chi tiết hiện cả bộ ảnh.
   */
  images?: string;
  /** Cách co ảnh: `cover` (mặc định, ảnh hàng hóa) | `contain` (logo, không cắt) */
  imageFit?: 'cover' | 'contain';
  /** Sắp xếp danh sách phân trang, mặc định `code` */
  sortBy?: string;
  row: {
    /** Dòng chính (đậm), mặc định `code` */
    title?: string;
    /** Dòng phụ, mặc định `name` */
    subtitle?: string;
    tags?: CategoryTag[];
  };
  /** Thông tin chung ở màn chi tiết (theo thứ tự). Không cần khai báo `isActive` */
  fields: CategoryField[];
  hiddenTextAction?: boolean;
}
