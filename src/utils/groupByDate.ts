/** Một nhóm dòng cùng ngày — dùng làm section của SectionList */
export interface DateSection<T> {
  /** "YYYY-MM-DD" (rỗng nếu dòng không có ngày) */
  key: string;
  data: T[];
}

/**
 * Gom các dòng **liền nhau** cùng ngày thành 1 nhóm (danh sách đã sắp theo
 * ngày từ server, tải thêm theo trang vẫn nối đúng vào nhóm cuối).
 */
export const groupByDate = <T>(
  items: readonly T[],
  getDate: (item: T) => string | null | undefined,
): DateSection<T>[] => {
  const sections: DateSection<T>[] = [];
  let last: DateSection<T> | undefined;
  for (const item of items) {
    const key = getDate(item)?.slice(0, 10) ?? '';
    if (!last || last.key !== key) {
      last = { key, data: [] };
      sections.push(last);
    }
    last.data.push(item);
  }
  return sections;
};
