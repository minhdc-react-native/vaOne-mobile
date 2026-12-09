import { getTimeRange, TimeRangeKey } from '@/utils/timeRange';

/** Body POST /api/app/cash-out-exchange/execute (web: ICashOutExchangeFilter) */
export interface CashOutExchangeBody {
  time: string;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  currencyCodes: string[];
  gainAccountCode: string;
  lossAccountCode: string;
  confirmWarnings: boolean;
}

export const buildCashOutExchangeBody = (
  time: TimeRangeKey,
  currencyCodes: string[],
  gainAccountCode: string | null,
  lossAccountCode: string | null,
  now = new Date(),
  year = now.getFullYear(),
): CashOutExchangeBody => {
  const range = getTimeRange(time, now, year);
  if (!range) {
    throw new Error(`Kỳ "${time}" không hợp lệ cho tính tỷ giá xuất quỹ`);
  }
  return {
    time,
    fromDate: range.from,
    toDate: range.to,
    currencyCodes: [...new Set(currencyCodes)],
    gainAccountCode: gainAccountCode ?? '',
    lossAccountCode: lossAccountCode ?? '',
    confirmWarnings: false,
  };
};

/** 1 chứng từ làm quỹ ngoại tệ bị âm (web: ViewErrorDialog) */
export interface NegativeBalanceLine {
  id?: string;
  voucherId?: string;
  voucherCode?: string;
  voucherNo?: string;
  voucherDate?: string;
  currencyCode?: string;
  balanceBefore?: number;
  amount?: number;
}

export const NEGATIVE_BALANCE_CODE = 'CashOut:NegativeBalance';

/**
 * Lỗi ABP "CashOut:NegativeBalance" (web: useApiMutation handledErrorCodes):
 * body { error: { code, message, data: { lines } } } -> trả null nếu là lỗi khác.
 */
export const parseNegativeBalance = (
  data: unknown,
): { message: string; lines: NegativeBalanceLine[] } | null => {
  const body = data as
    | {
        code?: string;
        error?: {
          code?: string;
          message?: string;
          data?: { lines?: NegativeBalanceLine[] };
        };
      }
    | undefined;
  const code = body?.code || body?.error?.code;
  if (code !== NEGATIVE_BALANCE_CODE) {
    return null;
  }
  return {
    message: body?.error?.message ?? '',
    lines: body?.error?.data?.lines ?? [],
  };
};
