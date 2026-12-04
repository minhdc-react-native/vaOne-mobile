/**
 * Định dạng ngày dùng chung (không cần dayjs).
 * Định dạng SỐ: dùng hook `useNumberFormat` (theo tham số hệ thống của tenant).
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-12-03T00:00:00" -> "03/12/2026" (không đổi múi giờ) */
export const formatDate = (iso?: string | null) => {
  if (!iso) {
    return '';
  }
  const [y, m, d] = iso.slice(0, 10).split('-');
  return d && m && y ? `${d}/${m}/${y}` : iso;
};

/** Date -> "YYYY-MM-DD" theo giờ máy (dùng cho filter API) */
export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
