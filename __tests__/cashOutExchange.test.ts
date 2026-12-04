import {
  buildCashOutExchangeBody,
  parseNegativeBalance,
} from '../src/screens/tools/cashOutExchange/cashOutExchangeUtils';

const now = new Date(2026, 11, 4);

test('body tính tỷ giá xuất quỹ', () => {
  expect(
    buildCashOutExchangeBody(
      'last_month',
      ['USD', 'EUR', 'USD'],
      '515',
      null,
      now,
    ),
  ).toEqual({
    time: 'last_month',
    fromDate: '2026-11-01',
    toDate: '2026-11-30',
    currencyCodes: ['USD', 'EUR'],
    gainAccountCode: '515',
    lossAccountCode: '',
    confirmWarnings: false,
  });
  expect(() => buildCashOutExchangeBody('all', [], null, null, now)).toThrow();
});

test('nhận diện lỗi quỹ âm, bỏ qua lỗi khác', () => {
  const lines = [
    { voucherId: 'v1', voucherCode: 'PCT', voucherNo: 'PC01', amount: 100 },
  ];
  expect(
    parseNegativeBalance({
      error: {
        code: 'CashOut:NegativeBalance',
        message: 'Quỹ âm',
        data: { lines },
      },
    }),
  ).toEqual({ message: 'Quỹ âm', lines });
  expect(parseNegativeBalance({ code: 'CashOut:NegativeBalance' })).toEqual({
    message: '',
    lines: [],
  });
  expect(
    parseNegativeBalance({ error: { code: 'Other', message: 'x' } }),
  ).toBeNull();
  expect(parseNegativeBalance(undefined)).toBeNull();
});
