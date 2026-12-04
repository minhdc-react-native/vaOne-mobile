// Registry thật kéo theo icon (ESM) mà Jest chưa biên dịch -> chỉ mock hàm cần dùng
jest.mock('../src/constants/documentTypes', () => ({
  hasDocumentDetail: (code?: string | null) =>
    ['PTT', 'PCT', 'GBC', 'GBN', 'PNH'].includes(code ?? ''),
}));

import { buildCashBookGroups } from '../src/screens/reports/cashBook/cashBookUtils';

const rows = [
  {
    description: 'Số dư đầu kỳ',
    balanceAmountLC: 10_000_000,
    bold: true,
    accountCodeGroup: '1111',
  },
  {
    postingDate: '2026-12-01T00:00:00',
    receiptVoucherNo: 'PT001',
    voucherCode: 'PTT',
    voucherOrderId: 'v1',
    description: 'Thu tiền bán hàng',
    partnerName: 'Công ty A',
    receiptAmountLC: 5_000_000,
    balanceAmountLC: 15_000_000,
    accountCodeGroup: '1111',
  },
  {
    postingDate: '2026-12-01T00:00:00',
    paymentVoucherNo: 'PC001',
    voucherCode: 'PCT',
    voucherOrderId: 'v2',
    description: 'Chi tạm ứng',
    paymentAmountLC: 2_000_000,
    balanceAmountLC: 13_000_000,
    accountCodeGroup: '1111',
  },
  {
    postingDate: '2026-12-03T00:00:00',
    paymentVoucherNo: 'PK001',
    voucherCode: 'PK',
    voucherOrderId: 'v3',
    description: 'Chứng từ khác',
    paymentAmountLC: 1_000_000,
    balanceAmountLC: 12_000_000,
    accountCodeGroup: '1111',
  },
  {
    description: 'Tổng phát sinh trong kỳ',
    receiptAmountLC: 5_000_000,
    paymentAmountLC: 3_000_000,
    bold: true,
    accountCodeGroup: '1111',
  },
  {
    description: 'Số dư cuối kỳ',
    balanceAmountLC: 12_000_000,
    bold: true,
    accountCodeGroup: '1111',
  },
  { description: 'Dòng ẩn', isNotPrint: true, receiptAmountLC: 999 },
];

test('tách tổng hợp, phát sinh và nhóm theo ngày', () => {
  const [g, ...rest] = buildCashBookGroups(rows as any, '1111', 'VND');
  expect(rest).toHaveLength(0);
  expect(g).toMatchObject({
    accountCode: '1111',
    currencyCode: 'VND',
    isForeign: false,
    opening: 10_000_000,
    totalReceipt: 5_000_000,
    totalPayment: 3_000_000,
    closing: 12_000_000,
    entryCount: 3,
  });
  expect(g.sections.map(s => [s.title, s.data.length])).toEqual([
    ['2026-12-01', 2],
    ['2026-12-03', 1],
  ]);
  const [pt, pc] = g.sections[0].data;
  expect(pt).toMatchObject({
    voucherNo: 'PT001',
    direction: 'in',
    amount: 5_000_000,
    balance: 15_000_000,
    voucher: { id: 'v1', code: 'PTT' },
  });
  expect(pc).toMatchObject({
    voucherNo: 'PC001',
    direction: 'out',
    amount: 2_000_000,
  });
  // Loại chứng từ chưa có màn chi tiết trên mobile -> không mở được
  expect(g.sections[1].data[0].voucher).toBeUndefined();
});

test('không có dòng tổng hợp -> tự tính từ phát sinh', () => {
  const [g] = buildCashBookGroups(rows.slice(1, 3) as any, '1111', 'VND');
  expect(g).toMatchObject({
    opening: 0,
    totalReceipt: 5_000_000,
    totalPayment: 2_000_000,
    closing: 3_000_000,
  });
});

test('TK cha 111 -> tách nhóm theo quỹ và ngoại tệ', () => {
  const groups = buildCashBookGroups(
    [
      {
        accountCodeGroup: '1111',
        receiptVoucherNo: 'PT1',
        receiptAmountLC: 100,
        balanceAmountLC: 100,
      },
      {
        accountCodeGroup: '1112',
        currencyCode: 'USD',
        receiptVoucherNo: 'PT2',
        receiptAmount: 10,
        receiptAmountLC: 250_000,
        balanceAmount: 10,
        balanceAmountLC: 250_000,
      },
    ] as any,
    '111',
    'VND',
  );
  expect(groups.map(g => [g.accountCode, g.currencyCode, g.isForeign])).toEqual(
    [
      ['1111', 'VND', false],
      ['1112', 'USD', true],
    ],
  );
  expect(groups[1].sections[0].data[0]).toMatchObject({
    amount: 250_000,
    foreignAmount: 10,
    foreignBalance: 10,
  });
});
