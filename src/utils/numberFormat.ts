/**
 * Định dạng số theo tham số hệ thống — bám theo web vaOnline2026:
 * - DEFAULT_PARAM_SYSTEM: src/features/store/appStore.ts (chỉ lấy nhóm định dạng số)
 * - mapSystemParams:      src/constants/paramSystem.ts
 * - getDecimal:           src/features/hooks/useDecimal.ts
 * - formatNumber:         src/shared/utils/helper.ts
 */

export const DEFAULT_PARAM_SYSTEM = {
  displayZero: '',
  thousandSeparator: ' ',
  decimalSeparator: '.',
  localCurrencyDecimalPlaces: 0,
  foreignCurrencyDecimalPlaces: 2,
  localUnitPriceDecimalPlaces: 2,
  foreignUnitPriceDecimalPlaces: 2,
  quantityDecimalPlaces: 2,
  exchangeRateDecimalPlaces: 2,
  ratioDecimalPlaces: 0,
};

export type ParamSystem = typeof DEFAULT_PARAM_SYSTEM;

/** Loại số (web: FormatNumberType) quyết định số chữ số thập phân */
export type NumberFormatType =
  | 'amount' // tiền hạch toán
  | 'foreignAmount' // tiền ngoại tệ
  | 'price' // đơn giá
  | 'foreignPrice' // đơn giá ngoại tệ
  | 'quantity' // số lượng
  | 'exchange' // tỷ giá
  | 'ratio'; // tỷ lệ

/** Cấu hình server trả về dạng chuỗi -> ép kiểu theo giá trị mặc định (web: mapSystemParams) */
export const mapSystemParams = (
  data: Record<string, string | undefined> | null | undefined,
): ParamSystem =>
  Object.fromEntries(
    Object.entries(DEFAULT_PARAM_SYSTEM).map(([key, defaultValue]) => {
      const value = data?.[key];
      if (value === undefined || value === null) {
        return [key, defaultValue];
      }
      if (typeof defaultValue === 'number') {
        const n = Number(value);
        return [key, Number.isFinite(n) ? n : defaultValue];
      }
      return [key, String(value)];
    }),
  ) as ParamSystem;

export const getDecimal = (
  params: ParamSystem,
  type: NumberFormatType = 'amount',
): number => {
  switch (type) {
    case 'foreignAmount':
      return params.foreignCurrencyDecimalPlaces;
    case 'price':
      return params.localUnitPriceDecimalPlaces;
    case 'foreignPrice':
      return params.foreignUnitPriceDecimalPlaces;
    case 'quantity':
      return params.quantityDecimalPlaces;
    case 'exchange':
      return params.exchangeRateDecimalPlaces;
    case 'ratio':
      return params.ratioDecimalPlaces;
    default:
      return params.localCurrencyDecimalPlaces;
  }
};

export interface NumberFormatOptions {
  displayZero?: string;
  thousandSeparator?: string;
  decimalSeparator?: string;
  decimalScale?: number;
}

/** Giống web formatNumber: 0 / rỗng -> displayZero; làm tròn theo decimalScale */
export const formatNumber = (
  value: number | string | null | undefined,
  options: NumberFormatOptions = {},
): string => {
  if (value == null || value === '' || value === 0) {
    return options.displayZero || '';
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return '';
  }
  const {
    thousandSeparator = ' ',
    decimalSeparator = '.',
    decimalScale,
  } = options;

  const rounded =
    typeof decimalScale === 'number' ? Number(num.toFixed(decimalScale)) : num;
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);

  // toFixed giữ đủ số lẻ (kể cả số 0 cuối) và tránh dạng 1e-7 của toString
  const raw =
    typeof decimalScale === 'number' ? abs.toFixed(decimalScale) : String(abs);
  const [intRaw, decimalPart] = raw.split('.');
  const integerPart = intRaw.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    thousandSeparator,
  );

  const result = decimalPart
    ? `${integerPart}${decimalSeparator}${decimalPart}`
    : integerPart;
  return isNegative ? `-${result}` : result;
};

export interface FormatByTypeOptions {
  /**
   * Hiện "0" thay vì `displayZero` — cho ô tổng / số dư nổi bật
   * (displayZero mặc định là chuỗi rỗng, hợp với bảng nhưng không hợp với thẻ tổng).
   */
  keepZero?: boolean;
}

/** Định dạng theo loại số + tham số hệ thống */
export const formatByType = (
  params: ParamSystem,
  value: number | string | null | undefined,
  type: NumberFormatType = 'amount',
  opts: FormatByTypeOptions = {},
): string => {
  const decimalScale = getDecimal(params, type);
  const isZero = value == null || value === '' || Number(value) === 0;
  if (isZero && opts.keepZero) {
    return decimalScale > 0
      ? `0${params.decimalSeparator}${'0'.repeat(decimalScale)}`
      : '0';
  }
  return formatNumber(value, { ...params, decimalScale });
};
