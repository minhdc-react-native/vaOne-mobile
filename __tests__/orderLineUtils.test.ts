import {
  isRevenueVoucher,
  orderLineValues,
} from '../src/screens/documents/order/orderLineUtils';

const line = {
  id: '1',
  price: 10,
  priceLC: 11,
  amount: 100,
  amountLC: 110,
  salePrice: 20,
  salePriceLC: 22,
  revenue: 200,
  revenueLC: 220,
};

test('mã bán hàng dùng giá bán / doanh thu', () => {
  expect(isRevenueVoucher('PBH')).toBe(true);
  expect(isRevenueVoucher('PXK')).toBe(true);
  expect(orderLineValues(line, true)).toEqual({
    price: 20,
    priceLC: 22,
    amount: 200,
    amountLC: 220,
  });
});

test('mã khác dùng giá / thành tiền', () => {
  expect(isRevenueVoucher('PMH')).toBe(false);
  expect(orderLineValues(line, false)).toEqual({
    price: 10,
    priceLC: 11,
    amount: 100,
    amountLC: 110,
  });
});
