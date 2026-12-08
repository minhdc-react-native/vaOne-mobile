import { parseFileIds } from '../src/utils/fileIds';

test('tách chuỗi id ảnh theo dấu ;', () => {
  expect(parseFileIds('a;b; c ')).toEqual(['a', 'b', 'c']);
  expect(parseFileIds('a')).toEqual(['a']);
});

test('rỗng / null / không phải chuỗi -> mảng rỗng', () => {
  expect(parseFileIds('')).toEqual([]);
  expect(parseFileIds(';;')).toEqual([]);
  expect(parseFileIds(null)).toEqual([]);
  expect(parseFileIds(undefined)).toEqual([]);
  expect(parseFileIds(123)).toEqual([]);
});

test('nhận diện nội dung SVG', () => {
  const { isSvgMarkup } = require('../src/utils/fileIds');
  expect(isSvgMarkup('<svg xmlns="http://www.w3.org/2000/svg"></svg>')).toBe(
    true,
  );
  expect(
    isSvgMarkup(
      '<?xml version="1.0"?>\n<!-- logo -->\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "x">\n<svg viewBox="0 0 1 1"/>',
    ),
  ).toBe(true);
  expect(isSvgMarkup('�PNG\r\n')).toBe(false);
  expect(isSvgMarkup('<html><svg></svg></html>')).toBe(false);
  expect(isSvgMarkup({ error: {} })).toBe(false);
  expect(isSvgMarkup(undefined)).toBe(false);
});
