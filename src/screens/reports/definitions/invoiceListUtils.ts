/**
 * Bảng kê hóa đơn mua vào / bán ra — bám theo web vaOnline2026:
 * src/features/reports/list-reports/invoice-list-report-utils.ts
 * (getInvoiceListDisplayRowType, groupInvoiceListDisplayRows).
 */
import { isGroupTotalTitle, isTotalTitle } from '../engine/reportUtils';
import type { Row } from '../engine/types';

export type InvoiceListType = 'purchase' | 'sales';

/**
 * Trường mã / tên nhóm: mua vào theo taxItemGroup, bán ra theo salesGroup
 * (trường đầu tiên là chuẩn; trường sau chỉ để đỡ khi server trả tên khác).
 */
const GROUP_FIELDS = {
  purchase: { codes: ['taxItemGroup'], names: ['taxItemGroupName'] },
  sales: {
    codes: ['salesGroup', 'taxItemGroup'],
    names: ['salesGroupName', 'taxItemGroupName'],
  },
} as const;

const AMOUNTS = ['amountWithoutTaxLC', 'taxAmountLC'] as const;

const filled = (v: unknown) => v != null && String(v).trim() !== '';

/**
 * 1 hóa đơn, 2 cộng nhóm, 3 tổng cộng. Bản cũ không có rowType: dòng có số
 * hóa đơn / chứng từ là hóa đơn, còn lại nhận theo nội dung.
 */
export const invoiceRowType = (r: Row): number | null => {
  const v =
    typeof r.rowType === 'number'
      ? r.rowType
      : typeof r.rowType === 'string' && r.rowType.trim()
      ? Number(r.rowType)
      : NaN;
  if (v === 1 || v === 2 || v === 3) {
    return v;
  }
  if (r.invoiceNo || r.voucherNo || r.voucherOrderId || r.ord != null) {
    return 1;
  }
  if (isTotalTitle(r.description)) {
    return 3;
  }
  if (isGroupTotalTitle(r.description)) {
    return 2;
  }
  return null;
};

/** "Cộng nhóm 4" / "Group total 4" -> "4" */
const codeFromTitle = (r: Row) =>
  /^(?:cộng nhóm|group total)\s+(\S+)/i
    .exec(
      String(r.description ?? '')
        .normalize('NFC')
        .trim(),
    )?.[1]
    ?.replace(/[:.]$/, '') ?? null;

type Group = { documents: Row[]; summary?: Row };

/**
 * Đưa dòng cộng nhóm (rowType 2) lên đầu nhóm làm dòng tiêu đề
 * "<tên nhóm> (<số hóa đơn>)" in đậm, rồi đến các hóa đơn của nhóm; dòng
 * không thuộc nhóm nào và dòng tổng cộng xếp sau cùng.
 *
 * - Hóa đơn có mã / tên nhóm: gom theo mã (web: groupInvoiceListDisplayRows).
 * - Hóa đơn thiếu mã nhóm: gom theo vị trí — các hóa đơn liền trước dòng cộng
 *   nhóm (server trả nhóm sau chi tiết), hoặc liền sau nếu server trả dòng nhóm
 *   trước.
 *
 * `groupName(code)`: tên nhóm khi server không trả tên (VD nhãn i18n).
 */
export const groupInvoiceListRows = (
  type: InvoiceListType,
  rows: Row[],
  groupName?: (code: string) => string | undefined,
): Row[] => {
  const fields = GROUP_FIELDS[type];
  const codeField = fields.codes[0];
  const nameField = fields.names[0];
  const codeOf = (r: Row): string | null => {
    const f = fields.codes.find(k => filled(r[k]));
    return f
      ? String(r[f]).trim()
      : invoiceRowType(r) === 2
      ? codeFromTitle(r)
      : null;
  };
  const nameOf = (r: Row) => {
    const f = fields.names.find(k => filled(r[k]));
    return f ? String(r[f]).trim() : '';
  };

  const totals: Row[] = [];
  const body: Row[] = [];
  for (const r of rows) {
    (invoiceRowType(r) === 3 ? totals : body).push(r);
  }
  const isSummary = (r: Row) => invoiceRowType(r) === 2;
  const details = body.filter(r => !isSummary(r));
  const keyed = details.every(r => codeOf(r) != null || nameOf(r));

  const groups: Group[] = [];
  const others: Row[] = [];

  if (keyed) {
    // Dòng chỉ có tên nhóm (không có mã) -> ghép vào nhóm cùng tên có mã
    const codeByName = new Map<string, string>();
    for (const r of body) {
      const name = nameOf(r);
      const code = codeOf(r);
      if (name && code != null) {
        codeByName.set(name, code);
      }
    }
    const byKey = new Map<string, Group>();
    for (const r of body) {
      const name = nameOf(r);
      const code = codeOf(r) ?? codeByName.get(name) ?? null;
      if (!name && code == null) {
        others.push(r);
        continue;
      }
      const key = code != null ? `code:${code}` : `name:${name}`;
      let group = byKey.get(key);
      if (!group) {
        group = { documents: [] };
        byKey.set(key, group);
        groups.push(group);
      }
      if (isSummary(r)) {
        group.summary = r;
      } else {
        group.documents.push(r);
      }
    }
  } else {
    const firstSummary = body.findIndex(isSummary);
    const firstDetail = body.findIndex(r => !isSummary(r));
    const headerFirst = firstSummary >= 0 && firstSummary < firstDetail;
    let current: Group | null = null;
    let pending: Row[] = [];
    for (const r of body) {
      if (!isSummary(r)) {
        if (headerFirst) {
          (current ? current.documents : others).push(r);
        } else {
          pending.push(r);
        }
        continue;
      }
      if (headerFirst) {
        current = { summary: r, documents: [] };
        groups.push(current);
      } else {
        groups.push({ summary: r, documents: pending });
        pending = [];
      }
    }
    others.push(...pending);
  }

  const result: Row[] = [];
  for (const group of groups) {
    const source = group.summary ?? group.documents[0];
    if (!source) {
      continue;
    }
    const code =
      codeOf(source) ??
      group.documents.map(codeOf).find(c => c != null) ??
      null;
    const name =
      nameOf(source) ||
      group.documents.map(nameOf).find(Boolean) ||
      (code != null ? groupName?.(code) : undefined) ||
      (group.summary?.description as string | undefined) ||
      code ||
      '';
    const amounts = group.summary
      ? {}
      : Object.fromEntries(
          AMOUNTS.map(f => [
            f,
            group.documents.some(d => d[f] != null)
              ? group.documents.reduce(
                  (s, d) => s + (typeof d[f] === 'number' ? d[f] : 0),
                  0,
                )
              : null,
          ]),
        );
    // Không có dòng cộng nhóm -> dựng mới, không lấy trường của hóa đơn
    result.push({
      ...group.summary,
      ...amounts,
      rowType: 2,
      // Giữ kiểu gốc của mã (số) nếu server có trả
      [codeField]:
        [source, ...group.documents]
          .flatMap(r => fields.codes.map(k => r[k]))
          .find(filled) ?? code,
      [nameField]: name,
      groupLabel: `${name} (${group.documents.length})`,
      isGroupHeader: true,
      bold: true,
    });
    result.push(...group.documents);
  }
  return [...result, ...others, ...totals];
};
