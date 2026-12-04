/**
 * Loại chứng từ đã có màn chi tiết `VoucherDetail` trên mobile.
 * Báo cáo dùng danh sách này để biết dòng nào chạm vào mở được chứng từ.
 * Thêm mã khi làm màn chi tiết cho loại chứng từ mới.
 */
export const VOUCHER_DETAIL_CODES = ['PTT', 'PCT', 'GBC', 'GBN'] as const;
export type VoucherDetailCode = (typeof VOUCHER_DETAIL_CODES)[number];

export const hasVoucherDetail = (
  code?: string | null,
): code is VoucherDetailCode =>
  !!code && (VOUCHER_DETAIL_CODES as readonly string[]).includes(code);
