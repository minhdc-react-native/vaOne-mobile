/** "id1;id2" -> ['id1', 'id2'] (web: api/hooks/useFile.ts useFiles split(";")) */
export const parseFileIds = (value: unknown): string[] =>
  typeof value === 'string'
    ? value
        .split(';')
        .map(s => s.trim())
        .filter(Boolean)
    : [];

/**
 * Nội dung tệp có phải ảnh SVG không (RN `Image` không vẽ được SVG).
 * Chấp nhận phần mở đầu `<?xml ...?>`, chú thích, DOCTYPE trước thẻ `<svg`.
 */
export const isSvgMarkup = (text: unknown): text is string =>
  typeof text === 'string' &&
  /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/i.test(
    text,
  );
