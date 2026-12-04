import { buildInventoryCostBody } from '../src/screens/tools/inventoryCost/inventoryCostUtils';

const now = new Date(2026, 11, 4);

test('body theo kỳ tháng / quý, kho rỗng = tất cả, bỏ trùng mặt hàng', () => {
  expect(buildInventoryCostBody('this_month', null, [], now)).toEqual({
    time: 'this_month',
    fromDate: '2026-12-01',
    toDate: '2026-12-31',
    productIds: [],
    warehouseId: '',
  });
  expect(buildInventoryCostBody('q3', 'kho-1', ['a', 'b', 'a'], now)).toEqual({
    time: 'q3',
    fromDate: '2026-07-01',
    toDate: '2026-09-30',
    productIds: ['a', 'b'],
    warehouseId: 'kho-1',
  });
});

test('kỳ "Tất cả" không hợp lệ', () => {
  expect(() => buildInventoryCostBody('all', null, [], now)).toThrow();
});
