import { useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useParamSystemStore } from '@/store/paramSystemStore';
import {
  formatByType,
  FormatByTypeOptions,
  NumberFormatType,
} from '@/utils/numberFormat';

/**
 * Định dạng số theo tham số hệ thống của tenant (web: useDecimal().getFormatNumber).
 * Dùng hook này thay vì hàm thuần để màn hình tự vẽ lại khi cấu hình tải về.
 *
 *   const { fmt, money } = useNumberFormat();
 *   fmt(25450, 'exchange')          // tỷ giá
 *   money(v.amount, v.currencyCode) // tiền: tự chọn amount / foreignAmount
 */
export const useNumberFormat = () => {
  const params = useParamSystemStore(s => s.params);
  const baseCurrency = useAuthStore(
    s => s.selectedOrgUnit?.currencyCode ?? 'VND',
  );

  const fmt = useCallback(
    (
      value: number | string | null | undefined,
      type: NumberFormatType = 'amount',
      opts?: FormatByTypeOptions,
    ) => formatByType(params, value, type, opts),
    [params],
  );

  /** Số tiền: loại tiền khác tiền hạch toán của ĐVCS -> số lẻ ngoại tệ */
  const money = useCallback(
    (
      value: number | string | null | undefined,
      currencyCode?: string | null,
      opts?: FormatByTypeOptions,
    ) =>
      formatByType(
        params,
        value,
        currencyCode &&
          currencyCode.toUpperCase() !== baseCurrency.toUpperCase()
          ? 'foreignAmount'
          : 'amount',
        opts,
      ),
    [baseCurrency, params],
  );

  return { fmt, money, params, baseCurrency };
};
