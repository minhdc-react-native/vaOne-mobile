import type { Account } from '@/types/account';

export interface AccountRow {
  account: Account;
  /** Cấp trong cây, gốc = 0 */
  level: number;
  hasChildren: boolean;
}

/** Trải phẳng cây tài khoản theo thứ tự hiển thị (cha trước, con sau) */
export const flattenAccountTree = (
  nodes: Account[] = [],
  level = 0,
): AccountRow[] =>
  nodes.flatMap(account => [
    { account, level, hasChildren: !!account.children?.length },
    ...flattenAccountTree(account.children, level + 1),
  ]);

/**
 * Số bậc của cây tài khoản (gốc = bậc 1) — web: getMaxLevel
 * (shared/components/DataTable/utils/helper.ts), dùng cho useGetLevelAccount.
 */
export const getMaxAccountLevel = (nodes: Account[] = [], level = 1): number =>
  nodes.reduce(
    (max, a) =>
      a.children?.length
        ? Math.max(max, getMaxAccountLevel(a.children, level + 1))
        : max,
    level,
  );

/** Bỏ dấu tiếng Việt để tìm "tien mat" ra "Tiền mặt" */
export const removeDiacritics = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

const normalizeSearch = (s?: string | null) =>
  removeDiacritics(s ?? '')
    .toLowerCase()
    .trim();

export type AccountStatusFilter = 'all' | 'active' | 'inactive';

/** Lọc theo trạng thái + từ khóa (mã, tên, tên tiếng Anh) */
export const filterAccountRows = (
  rows: AccountRow[],
  keyword: string,
  status: AccountStatusFilter,
): AccountRow[] => {
  const q = normalizeSearch(keyword);
  return rows.filter(({ account: a }) => {
    if (status === 'active' && !a.isActive) {
      return false;
    }
    if (status === 'inactive' && a.isActive) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      normalizeSearch(a.code).startsWith(q) ||
      normalizeSearch(a.name).includes(q) ||
      normalizeSearch(a.englishName).includes(q)
    );
  });
};
