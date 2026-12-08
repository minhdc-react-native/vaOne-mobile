import type { CategoryItem, CategoryStatusFilter } from '@/types/category';
import { removeDiacritics } from './accountTree';

/**
 * Xử lý danh mục dạng cây (web: flattenTreeAll + lọc của DataTable khi expandTree).
 * Hàm thuần — có unit test ở __tests__/categoryTree.test.ts.
 */
export interface CategoryTreeRow {
  item: CategoryItem;
  /** Cấp trong cây, gốc = 0 */
  level: number;
  hasChildren: boolean;
  /** Bản ghi cha (undefined ở gốc) */
  parent?: CategoryItem;
}

/** Trải phẳng cây theo thứ tự hiển thị (cha trước, con sau) */
export const flattenCategoryTree = (
  nodes: CategoryItem[] | null | undefined,
  level = 0,
  parent?: CategoryItem,
): CategoryTreeRow[] =>
  (nodes ?? []).flatMap(item => [
    { item, level, hasChildren: !!item.children?.length, parent },
    ...flattenCategoryTree(item.children, level + 1, item),
  ]);

const normalize = (v: unknown) =>
  removeDiacritics(v == null ? '' : String(v))
    .toLowerCase()
    .trim();

/** Khớp trạng thái sử dụng (bản ghi không có `isActive` coi như đang dùng) */
export const matchStatus = (
  item: CategoryItem,
  status: CategoryStatusFilter,
) => {
  const active = item.isActive !== false;
  return status === 'all' || (status === 'active' ? active : !active);
};

/**
 * Lọc theo trạng thái + từ khóa (không dấu, không phân biệt hoa thường).
 * `keys`: các thuộc tính được tìm (VD: code, name).
 */
export const filterCategoryRows = (
  rows: CategoryTreeRow[],
  keyword: string,
  status: CategoryStatusFilter,
  keys: string[],
): CategoryTreeRow[] => {
  const q = normalize(keyword);
  return rows.filter(
    ({ item }) =>
      matchStatus(item, status) &&
      (!q || keys.some(k => normalize(item[k]).includes(q))),
  );
};
