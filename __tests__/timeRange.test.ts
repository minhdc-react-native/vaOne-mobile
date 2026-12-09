import { getTimeRange, yearOptions } from '../src/utils/timeRange';

// Thứ Năm 03/12/2026
const now = new Date(2026, 11, 3);
const r = (k: Parameters<typeof getTimeRange>[0], at = now) =>
  getTimeRange(k, at);

test('ngày & tuần (tuần bắt đầu thứ Hai)', () => {
  expect(r('today')).toEqual({ from: '2026-12-03', to: '2026-12-03' });
  expect(r('yesterday')).toEqual({ from: '2026-12-02', to: '2026-12-02' });
  expect(r('this_week')).toEqual({ from: '2026-11-30', to: '2026-12-06' });
  expect(r('last_week')).toEqual({ from: '2026-11-23', to: '2026-11-29' });
  // Chủ nhật vẫn thuộc tuần bắt đầu từ thứ Hai trước đó
  expect(r('this_week', new Date(2026, 11, 6))).toEqual({
    from: '2026-11-30',
    to: '2026-12-06',
  });
});

test('12 tháng của năm hiện tại, có năm nhuận', () => {
  expect(r('jan')).toEqual({ from: '2026-01-01', to: '2026-01-31' });
  expect(r('feb')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  expect(r('feb', new Date(2028, 5, 1))).toEqual({
    from: '2028-02-01',
    to: '2028-02-29',
  });
  expect(r('dec')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
});

test('quý', () => {
  expect(r('q1')).toEqual({ from: '2026-01-01', to: '2026-03-31' });
  expect(r('q2')).toEqual({ from: '2026-04-01', to: '2026-06-30' });
  expect(r('q3')).toEqual({ from: '2026-07-01', to: '2026-09-30' });
  expect(r('q4')).toEqual({ from: '2026-10-01', to: '2026-12-31' });
});

test('kỳ tổng hợp, kể cả khi lùi qua năm trước', () => {
  expect(r('this_month')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  expect(r('last_month')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
  expect(r('this_quarter')).toEqual({ from: '2026-10-01', to: '2026-12-31' });
  expect(r('last_quarter')).toEqual({ from: '2026-07-01', to: '2026-09-30' });
  expect(r('this_year')).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  expect(r('last_year')).toEqual({ from: '2025-01-01', to: '2025-12-31' });
  const jan = new Date(2027, 0, 15);
  expect(r('last_month', jan)).toEqual({
    from: '2026-12-01',
    to: '2026-12-31',
  });
  expect(r('last_quarter', jan)).toEqual({
    from: '2026-10-01',
    to: '2026-12-31',
  });
  expect(r('all')).toBeNull();
});

test('getTimeRange theo năm được chọn (ngày/tháng lấy từ now)', () => {
  expect(getTimeRange('this_month', now, 2024)).toEqual({
    from: '2024-12-01',
    to: '2024-12-31',
  });
  expect(getTimeRange('this_year', now, 2025)).toEqual({
    from: '2025-01-01',
    to: '2025-12-31',
  });
  expect(getTimeRange('q2', now, 2025)).toEqual({
    from: '2025-04-01',
    to: '2025-06-30',
  });
});

test('yearOptions: từ năm startDate đến năm hiện tại, mới nhất trước', () => {
  expect(yearOptions('2023-06-15T00:00:00', now)).toEqual([
    2026, 2025, 2024, 2023,
  ]);
  expect(yearOptions('2026-01-01', now)).toEqual([2026]);
  // Ngày sau năm hiện tại hoặc không có -> chỉ năm hiện tại
  expect(yearOptions('2030-01-01', now)).toEqual([2026]);
  expect(yearOptions(null, now)).toEqual([2026]);
  expect(yearOptions(undefined, now)).toEqual([2026]);
  expect(yearOptions('không hợp lệ', now)).toEqual([2026]);
});
