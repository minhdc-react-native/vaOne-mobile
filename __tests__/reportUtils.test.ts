import {
  accountObjects,
  dates,
  datesT,
  defaultRowKind,
  filterKey,
  getVoucherRef,
  idsOrNull,
  joinCodes,
  ledgerRowKind,
  missingRequired,
  moneyBookTotal,
  pendingDefaults,
  pick,
  searchRows,
  splitTotal,
  sumRows,
} from '../src/screens/reports/engine/reportUtils';
import type { FilterField, Row } from '../src/screens/reports/engine/types';

describe('nhận dạng dòng báo cáo', () => {
  it('dòng đầu kỳ / cuối kỳ là summary, tổng cộng là total (web isBoldReportSummary)', () => {
    expect(defaultRowKind({ description: '  Số dư  đầu kỳ ' })).toBe('summary');
    expect(defaultRowKind({ description: 'Closing balance' })).toBe('summary');
    expect(defaultRowKind({ description: 'Tổng cộng' })).toBe('total');
    expect(defaultRowKind({ isTotal: true })).toBe('total');
    expect(defaultRowKind({ description: 'Cộng nhóm 1' })).toBe('group');
    expect(defaultRowKind({ bold: true, description: 'TK 111' })).toBe('group');
    expect(defaultRowKind({ description: 'Thu tiền bán hàng' })).toBe('detail');
  });

  it('sổ có rowType: khác 2 là dòng tổng hợp', () => {
    expect(ledgerRowKind({ rowType: 2, description: 'Bán hàng' })).toBe(
      'detail',
    );
    expect(ledgerRowKind({ rowType: 1 })).toBe('summary');
    expect(ledgerRowKind({ rowType: 7 })).toBe('summary');
    expect(ledgerRowKind({ rowType: 8 })).toBe('total');
    expect(ledgerRowKind({ description: 'Số dư cuối kỳ' })).toBe('summary');
  });
});

describe('chứng từ gốc', () => {
  it('cần đủ voucherCode và voucherOrderId (web getReportVoucherReference)', () => {
    expect(
      getVoucherRef({ voucherCode: ' PTT ', voucherOrderId: 'v1' }),
    ).toEqual({
      code: 'PTT',
      id: 'v1',
    });
    expect(getVoucherRef({ voucherCode: 'PTT' })).toBeNull();
    expect(getVoucherRef({ voucherOrderId: 'v1' })).toBeNull();
  });
});

describe('bộ lọc -> tham số', () => {
  const accounts = [
    { id: '131', code: '131', name: 'Phải thu khách hàng' },
    { id: '1311', code: '1311', name: 'Phải thu ngắn hạn' },
  ];

  it('mã nối ";" và mảng rỗng -> null', () => {
    expect(joinCodes(accounts)).toBe('131;1311');
    expect(joinCodes(undefined)).toBe('');
    expect(idsOrNull([])).toBeNull();
    expect(idsOrNull(accounts)).toEqual(['131', '1311']);
  });

  it('tài khoản dạng [{code: {code, name, description}}]', () => {
    expect(accountObjects([accounts[0]])).toEqual([
      {
        131: {
          code: '131',
          name: 'Phải thu khách hàng',
          description: '131 - Phải thu khách hàng',
        },
      },
    ]);
  });

  it('kỳ -> from/to, có hoặc không có giờ', () => {
    const now = new Date();
    const y = now.getFullYear();
    expect(dates({ time: 'q1' })).toEqual({
      from: `${y}-01-01`,
      to: `${y}-03-31`,
    });
    expect(datesT({ time: 'jan' }).to).toBe(`${y}-01-31T00:00:00`);
  });

  it('báo ô bắt buộc còn thiếu', () => {
    const fields: FilterField[] = [
      { key: 'time', kind: 'period' },
      {
        key: 'accountCode',
        kind: 'lookup',
        labelKey: 'x',
        required: true,
        source: { id: 'a', fetchPage: async () => ({ total: 0, data: [] }) },
      },
    ];
    expect(missingRequired(fields, {})?.key).toBe('accountCode');
    expect(missingRequired(fields, { accountCode: pick('131', '131') })).toBe(
      undefined,
    );
  });

  it('ô defaultFirst còn trống thì cần lấy mục đầu tiên (web defaultExist)', () => {
    const source = { id: 's', fetchPage: async () => ({ total: 0, data: [] }) };
    const fields: FilterField[] = [
      { key: 'time', kind: 'period' },
      { key: 'a', kind: 'lookup', labelKey: 'x', source, defaultFirst: true },
      { key: 'b', kind: 'lookup', labelKey: 'x', source, defaultFirst: true },
      { key: 'c', kind: 'lookup', labelKey: 'x', source },
    ];
    expect(
      pendingDefaults(fields, { b: pick('112', '112') }).map(f => f.key),
    ).toEqual(['a']);
  });

  it('khóa cache ổn định, danh mục chỉ lấy id', () => {
    expect(filterKey({ b: pick('x', 'X', 'Tên'), a: 'this_month' })).toBe(
      'a=this_month&b=x',
    );
  });
});

describe('dòng tổng', () => {
  const rows: Row[] = [
    { description: 'Số dư đầu kỳ', amount: 100 },
    { description: 'A', amount: 0.1 },
    { description: 'B', amount: 0.2 },
    { description: 'Tổng cộng', amount: 0.3, isTotal: true },
  ];

  it('tách dòng tổng cuối cùng làm thẻ tổng', () => {
    const r = splitTotal(rows, defaultRowKind);
    expect(r.total?.description).toBe('Tổng cộng');
    expect(r.rows).toHaveLength(3);
  });

  it('tự cộng trên dòng chi tiết, bỏ sai số dấu phẩy động', () => {
    expect(sumRows(rows.slice(0, 3), ['amount'], defaultRowKind)).toEqual({
      isTotal: true,
      amount: 0.3,
    });
  });
});

describe('tìm trong báo cáo', () => {
  const rows: Row[] = [
    { description: 'Số dư đầu kỳ' },
    { description: 'Thu tiền Công ty Đông Á' },
    { description: 'Chi mua văn phòng phẩm' },
  ];

  it('bỏ dấu, chỉ giữ dòng chi tiết khớp mọi từ', () => {
    const found = searchRows(
      rows,
      'dong a',
      defaultRowKind,
      r => r.description,
    );
    expect(found.map(r => r.description)).toEqual(['Thu tiền Công ty Đông Á']);
    expect(searchRows(rows, '  ', defaultRowKind, r => r.description)).toBe(
      rows,
    );
  });
});

describe('thẻ tổng sổ quỹ (moneyBookTotal)', () => {
  // Chọn TK 111: server trả 2 quỹ, mỗi quỹ có dòng đầu kỳ / phát sinh / cuối kỳ
  const fund = (opening: number, rows: Row[], closing: number): Row[] => [
    { description: 'Số dư đầu kỳ', balanceAmountLC: opening },
    ...rows,
    { description: 'Tổng phát sinh trong kỳ', receiptAmountLC: 999 },
    { description: 'Số dư cuối kỳ', balanceAmountLC: closing },
  ];

  it('cộng thu / chi trên dòng có số chứng từ, đầu kỳ - cuối kỳ cộng các quỹ', () => {
    const rows = [
      ...fund(
        100,
        [
          { receiptVoucherNo: 'PT01', receiptAmountLC: 50 },
          { paymentVoucherNo: 'PC01', paymentAmountLC: 30 },
        ],
        120,
      ),
      ...fund(10, [{ receiptVoucherNo: 'PT02', receiptAmountLC: 5 }], 15),
    ];
    expect(moneyBookTotal(rows)).toEqual({
      isTotal: true,
      openingBalanceLC: 110,
      receiptAmountLC: 55,
      paymentAmountLC: 30,
      closingBalanceLC: 135,
    });
  });

  it('không có dòng cuối kỳ -> tồn = đầu kỳ + thu - chi; rỗng -> null', () => {
    expect(
      moneyBookTotal([
        { description: 'Số dư đầu kỳ', balanceAmountLC: 100 },
        { voucherNo: 'BC01', receiptAmountLC: 40 },
        { voucherNo: 'BN01', paymentAmountLC: 15.1 },
      ])?.closingBalanceLC,
    ).toBe(124.9);
    expect(moneyBookTotal([])).toBeNull();
  });
});
