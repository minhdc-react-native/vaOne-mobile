import {
  groupInvoiceListRows,
  invoiceRowType,
} from '../src/screens/reports/definitions/invoiceListUtils';

describe('bảng kê hóa đơn', () => {
  it('nhận loại dòng khi thiếu rowType', () => {
    expect(invoiceRowType({ rowType: '2' })).toBe(2);
    expect(invoiceRowType({ invoiceNo: '001' })).toBe(1);
    expect(invoiceRowType({ description: 'Tổng cộng' })).toBe(3);
    expect(invoiceRowType({ description: 'Cộng nhóm 1' })).toBe(2);
  });

  it('mua vào: dòng nhóm taxItemGroup lên trước hóa đơn, tổng cộng cuối', () => {
    const rows = [
      {
        rowType: 1,
        invoiceNo: 'A',
        taxItemGroup: 1,
        taxItemGroupName: 'N1',
        amountWithoutTaxLC: 10,
      },
      {
        rowType: 1,
        invoiceNo: 'B',
        taxItemGroup: 1,
        taxItemGroupName: 'N1',
        amountWithoutTaxLC: 20,
      },
      {
        rowType: 2,
        description: 'Cộng nhóm 1',
        taxItemGroup: 1,
        taxItemGroupName: 'N1',
        amountWithoutTaxLC: 30,
      },
      {
        rowType: 1,
        invoiceNo: 'C',
        taxItemGroup: 2,
        taxItemGroupName: 'N2',
        amountWithoutTaxLC: 5,
      },
      {
        rowType: 2,
        description: 'Cộng nhóm 2',
        taxItemGroup: 2,
        taxItemGroupName: 'N2',
        amountWithoutTaxLC: 5,
      },
      { rowType: 3, description: 'Tổng cộng', amountWithoutTaxLC: 35 },
    ];
    const out = groupInvoiceListRows('purchase', rows);
    expect(out.map(r => r.groupLabel ?? r.invoiceNo ?? r.description)).toEqual([
      'N1 (2)',
      'A',
      'B',
      'N2 (1)',
      'C',
      'Tổng cộng',
    ]);
    expect(out[0]).toMatchObject({
      isGroupHeader: true,
      bold: true,
      rowType: 2,
      amountWithoutTaxLC: 30,
    });
  });

  it('bán ra: nhóm theo salesGroup, thiếu dòng cộng nhóm thì tự cộng', () => {
    const rows = [
      {
        rowType: 1,
        invoiceNo: 'A',
        salesGroup: 4,
        salesGroupName: '10%',
        amountWithoutTaxLC: 100,
        taxAmountLC: 10,
        taxPercentage: 10,
      },
      {
        rowType: 1,
        invoiceNo: 'B',
        salesGroup: 4,
        salesGroupName: '10%',
        amountWithoutTaxLC: 50,
        taxAmountLC: 5,
      },
    ];
    const [header, ...rest] = groupInvoiceListRows('sales', rows);
    expect(header).toMatchObject({
      groupLabel: '10% (2)',
      salesGroup: 4,
      amountWithoutTaxLC: 150,
      taxAmountLC: 15,
    });
    expect(header.taxPercentage).toBeUndefined();
    expect(rest.map(r => r.invoiceNo)).toEqual(['A', 'B']);
  });
});

describe('bảng kê bán ra — dữ liệu thiếu mã nhóm trên dòng hóa đơn', () => {
  const name = (c: string) => `Nhóm ${c}`;

  it('server trả hóa đơn rồi mới đến cộng nhóm', () => {
    const rows = [
      { rowType: 1, invoiceNo: 'A', amountWithoutTaxLC: 1 },
      { rowType: 1, invoiceNo: 'B', amountWithoutTaxLC: 2 },
      { rowType: 2, description: 'Cộng nhóm 3', amountWithoutTaxLC: 3 },
      { rowType: 1, invoiceNo: 'C', amountWithoutTaxLC: 4 },
      { rowType: 2, description: 'Cộng nhóm 4', amountWithoutTaxLC: 4 },
      { rowType: 3, description: 'Tổng cộng', amountWithoutTaxLC: 7 },
    ];
    const out = groupInvoiceListRows('sales', rows, name);
    expect(out.map(r => r.groupLabel ?? r.invoiceNo ?? r.description)).toEqual([
      'Nhóm 3 (2)',
      'A',
      'B',
      'Nhóm 4 (1)',
      'C',
      'Tổng cộng',
    ]);
    expect(out[0]).toMatchObject({ salesGroup: '3', bold: true });
  });

  it('server trả dòng nhóm trước, có salesGroupName', () => {
    const rows = [
      {
        rowType: 2,
        salesGroup: 4,
        salesGroupName: '10%',
        amountWithoutTaxLC: 5,
      },
      { rowType: 1, invoiceNo: 'A', amountWithoutTaxLC: 5 },
      {
        rowType: 2,
        salesGroup: 1,
        salesGroupName: 'KCT',
        amountWithoutTaxLC: 0,
      },
      { rowType: 1, invoiceNo: 'B', amountWithoutTaxLC: 0 },
    ];
    const out = groupInvoiceListRows('sales', rows, name);
    expect(out.map(r => r.groupLabel ?? r.invoiceNo)).toEqual([
      '10% (1)',
      'A',
      'KCT (1)',
      'B',
    ]);
  });
});
