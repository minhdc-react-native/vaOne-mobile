import {
  filterCategoryRows,
  flattenCategoryTree,
  matchStatus,
} from '../src/utils/categoryTree';

const node = (code: string, name: string, extra: object = {}): any => ({
  id: code,
  code,
  name,
  isActive: true,
  ...extra,
});

const tree = [
  node('PB01', 'Phòng Kế toán', {
    children: [
      node('PB0101', 'Tổ Thuế'),
      node('PB0102', 'Tổ Công nợ', { isActive: false }),
    ],
  }),
  node('PB02', 'Phòng Kinh doanh', { children: [] }),
];

test('trải phẳng cây: thứ tự, cấp, có con, cha', () => {
  const rows = flattenCategoryTree(tree);
  expect(
    rows.map(r => [r.item.code, r.level, r.hasChildren, r.parent?.code]),
  ).toEqual([
    ['PB01', 0, true, undefined],
    ['PB0101', 1, false, 'PB01'],
    ['PB0102', 1, false, 'PB01'],
    ['PB02', 0, false, undefined],
  ]);
});

test('trải phẳng chấp nhận null / undefined', () => {
  expect(flattenCategoryTree(null)).toEqual([]);
  expect(flattenCategoryTree(undefined)).toEqual([]);
});

test('lọc trạng thái', () => {
  const rows = flattenCategoryTree(tree);
  const codes = (s: 'all' | 'active' | 'inactive') =>
    filterCategoryRows(rows, '', s, ['code', 'name']).map(r => r.item.code);
  expect(codes('all')).toHaveLength(4);
  expect(codes('inactive')).toEqual(['PB0102']);
  expect(codes('active')).toEqual(['PB01', 'PB0101', 'PB02']);
});

test('tìm không dấu, không phân biệt hoa thường, theo các trường khai báo', () => {
  const rows = flattenCategoryTree(tree);
  const find = (q: string, keys = ['code', 'name']) =>
    filterCategoryRows(rows, q, 'all', keys).map(r => r.item.code);
  expect(find('cong no')).toEqual(['PB0102']);
  expect(find('pb01')).toEqual(['PB01', 'PB0101', 'PB0102']);
  expect(find('thue', ['code'])).toEqual([]);
});

test('bản ghi không có isActive coi như đang sử dụng', () => {
  expect(matchStatus({ id: '1' }, 'active')).toBe(true);
  expect(matchStatus({ id: '1' }, 'inactive')).toBe(false);
});
