import { buildDepreciationBody } from '../src/screens/tools/depreciation/depreciationUtils';

const now = new Date(2026, 11, 4);

test('body tính khấu hao / phân bổ theo kỳ, không gửi time', () => {
  expect(buildDepreciationBody(1, 'this_month', now)).toEqual({
    type: 1,
    fromDate: '2026-12-01',
    toDate: '2026-12-31',
  });
  expect(buildDepreciationBody(2, 'q4', now)).toEqual({
    type: 2,
    fromDate: '2026-10-01',
    toDate: '2026-12-31',
  });
  expect(() => buildDepreciationBody(1, 'all', now)).toThrow();
});
