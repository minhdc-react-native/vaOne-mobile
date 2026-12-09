import {
  filterAccountRows,
  flattenAccountTree,
  getMaxAccountLevel,
} from '../src/utils/accountTree';

const acc = (code: string, name: string, extra: object = {}): any => ({
  id: code,
  code,
  name,
  isActive: true,
  ...extra,
});

const tree = [
  acc('111', 'Tiền mặt', {
    children: [
      acc('1111', 'Tiền Việt Nam'),
      acc('1112', 'Ngoại tệ', { englishName: 'Foreign currency' }),
    ],
  }),
  acc('112', 'Tiền gửi ngân hàng', { isActive: false }),
  acc('331', 'Phải trả cho người bán'),
];

test('trải phẳng cây: thứ tự, cấp, có con', () => {
  const rows = flattenAccountTree(tree);
  expect(rows.map(r => [r.account.code, r.level, r.hasChildren])).toEqual([
    ['111', 0, true],
    ['1111', 1, false],
    ['1112', 1, false],
    ['112', 0, false],
    ['331', 0, false],
  ]);
});

test('tìm theo đầu mã, tên không dấu, tên tiếng Anh', () => {
  const rows = flattenAccountTree(tree);
  const codes = (k: string, s: any = 'all') =>
    filterAccountRows(rows, k, s).map(r => r.account.code);
  expect(codes('111')).toEqual(['111', '1111', '1112']);
  expect(codes('11')).toEqual(['111', '1111', '1112', '112']);
  expect(codes('tien mat')).toEqual(['111']);
  expect(codes('NGAN HANG')).toEqual(['112']);
  expect(codes('foreign')).toEqual(['1112']);
  expect(codes('  ')).toHaveLength(5);
});

test('lọc trạng thái', () => {
  const rows = flattenAccountTree(tree);
  expect(
    filterAccountRows(rows, '', 'inactive').map(r => r.account.code),
  ).toEqual(['112']);
  expect(
    filterAccountRows(rows, 'tien', 'active').map(r => r.account.code),
  ).toEqual(['111', '1111']);
});

test('getMaxAccountLevel: độ sâu lớn nhất của cây (gốc = 1)', () => {
  expect(getMaxAccountLevel([])).toBe(1);
  expect(getMaxAccountLevel([acc('111', 'a')])).toBe(1);
  expect(getMaxAccountLevel(tree)).toBe(2);
  expect(
    getMaxAccountLevel([
      acc('112', 'b'),
      acc('131', 'c', {
        children: [acc('1311', 'd', { children: [acc('13111', 'e')] })],
      }),
    ]),
  ).toBe(3);
});
