import {
  DEFAULT_PARAM_SYSTEM,
  formatByType,
  formatNumber,
  mapSystemParams,
} from '../src/utils/numberFormat';

test('formatNumber giống web: phân cách, số lẻ, số âm, số 0', () => {
  const o = { thousandSeparator: ' ', decimalSeparator: '.' };
  expect(formatNumber(1250000, { ...o, decimalScale: 0 })).toBe('1 250 000');
  expect(formatNumber(1250000.5, { ...o, decimalScale: 0 })).toBe('1 250 001');
  expect(formatNumber(1234.5, { ...o, decimalScale: 2 })).toBe('1 234.50');
  expect(formatNumber(-1234567.891, { ...o, decimalScale: 2 })).toBe(
    '-1 234 567.89',
  );
  expect(formatNumber('25000', { ...o, decimalScale: 0 })).toBe('25 000');
  expect(
    formatNumber(1234.5, {
      thousandSeparator: '.',
      decimalSeparator: ',',
      decimalScale: 2,
    }),
  ).toBe('1.234,50');
  // Số 0 / rỗng -> displayZero
  expect(formatNumber(0, { displayZero: '' })).toBe('');
  expect(formatNumber(null, { displayZero: '-' })).toBe('-');
  expect(formatNumber(undefined, { displayZero: '0' })).toBe('0');
  expect(formatNumber('abc')).toBe('');
  // Rất nhỏ: không ra dạng 1e-7
  expect(formatNumber(0.0000001, { ...o, decimalScale: 2 })).toBe('0.00');
  expect(formatNumber(-0.001, { ...o, decimalScale: 0 })).toBe('0');
});

test('mapSystemParams: chuỗi -> kiểu của giá trị mặc định, thiếu thì dùng mặc định', () => {
  const p = mapSystemParams({
    thousandSeparator: '.',
    decimalSeparator: ',',
    displayZero: '-',
    localCurrencyDecimalPlaces: '0',
    foreignCurrencyDecimalPlaces: '3',
    exchangeRateDecimalPlaces: 'x', // sai -> mặc định
    enterAsTab: 'true', // không thuộc nhóm số -> bỏ qua
  });
  expect(p).toEqual({
    ...DEFAULT_PARAM_SYSTEM,
    thousandSeparator: '.',
    decimalSeparator: ',',
    displayZero: '-',
    localCurrencyDecimalPlaces: 0,
    foreignCurrencyDecimalPlaces: 3,
  });
  expect(mapSystemParams(null)).toEqual(DEFAULT_PARAM_SYSTEM);
});

test('formatByType chọn số lẻ theo loại số; keepZero cho ô tổng', () => {
  const p = { ...DEFAULT_PARAM_SYSTEM, quantityDecimalPlaces: 3 };
  expect(formatByType(p, 1500.567, 'amount')).toBe('1 501');
  expect(formatByType(p, 1500.567, 'foreignAmount')).toBe('1 500.57');
  expect(formatByType(p, 25450, 'exchange')).toBe('25 450.00');
  expect(formatByType(p, 2.5, 'quantity')).toBe('2.500');
  expect(formatByType(p, 0, 'amount')).toBe('');
  expect(formatByType(p, 0, 'amount', { keepZero: true })).toBe('0');
  expect(formatByType(p, null, 'foreignAmount', { keepZero: true })).toBe(
    '0.00',
  );
});
