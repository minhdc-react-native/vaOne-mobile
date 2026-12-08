import { groupByDate } from '../src/utils/groupByDate';

const d = (id: string, date?: string) => ({ id, date });

test('gom dòng liền nhau cùng ngày, bỏ phần giờ', () => {
  const s = groupByDate(
    [
      d('1', '2026-12-08T10:00:00'),
      d('2', '2026-12-08T00:00:00'),
      d('3', '2026-12-07'),
      d('4', '2026-12-08'),
    ],
    x => x.date,
  );
  expect(s.map(x => [x.key, x.data.map(i => i.id)])).toEqual([
    ['2026-12-08', ['1', '2']],
    ['2026-12-07', ['3']],
    ['2026-12-08', ['4']],
  ]);
});

test('không có ngày -> nhóm key rỗng; danh sách rỗng -> []', () => {
  expect(groupByDate([d('1')], x => x.date)).toEqual([
    { key: '', data: [d('1')] },
  ]);
  expect(groupByDate([], (x: { date?: string }) => x.date)).toEqual([]);
});
