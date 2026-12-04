import type { CashBookRow } from '@/types/report';
import { VOUCHER_TYPES, VoucherCode } from '../cashBankConfig';

/**
 * Xử lý dữ liệu sổ quỹ cho mobile. Server đã tính sẵn số dư lũy kế
 * và các dòng tổng hợp — app chỉ tách ra để hiển thị, giữ nguyên thứ tự dòng.
 */

type SummaryKind = 'opening' | 'movement' | 'closing';

const SUMMARY_TITLES: Record<string, SummaryKind> = {
  'số dư đầu kỳ': 'opening',
  'opening balance': 'opening',
  'tổng phát sinh trong kỳ': 'movement',
  'total movements in period': 'movement',
  'cộng phát sinh trong kỳ': 'movement',
  'số dư cuối kỳ': 'closing',
  'closing balance': 'closing',
};

const normalize = (s?: string | null) =>
  (s ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

const summaryKind = (row: CashBookRow): SummaryKind | null =>
  SUMMARY_TITLES[normalize(row.description)] ?? null;

const num = (v?: number | null) => (typeof v === 'number' ? v : 0);

export interface CashBookEntry {
  key: string;
  date: string; // YYYY-MM-DD (ngày ghi sổ)
  voucherNo: string;
  direction: 'in' | 'out';
  description: string;
  partnerName?: string | null;
  /** Số tiền quy đổi (tiền hạch toán) */
  amount: number;
  balance: number;
  /** Số tiền nguyên tệ — chỉ có khi quỹ ngoại tệ */
  foreignAmount?: number;
  foreignBalance?: number;
  /** Mở được chứng từ trên mobile? */
  voucher?: { id: string; code: VoucherCode };
}

export interface CashBookSection {
  title: string; // YYYY-MM-DD
  data: CashBookEntry[];
}

export interface CashBookGroup {
  key: string;
  accountCode: string;
  currencyCode: string;
  isForeign: boolean;
  opening: number;
  totalReceipt: number;
  totalPayment: number;
  closing: number;
  entryCount: number;
  sections: CashBookSection[];
}

/** Tách dữ liệu theo (tài khoản quỹ, loại tiền) giống web groupCashBookRows */
export const buildCashBookGroups = (
  rows: CashBookRow[],
  fallbackAccount: string,
  baseCurrency: string,
): CashBookGroup[] => {
  const groups = new Map<string, CashBookRow[]>();
  for (const row of rows) {
    if (row.isNotPrint) {
      continue;
    }
    const account = row.accountCodeGroup || row.accountCode || fallbackAccount;
    const key = `${account}|${row.currencyCode || ''}`;
    const list = groups.get(key);
    if (list) {
      list.push(row);
    } else {
      groups.set(key, [row]);
    }
  }

  return [...groups.entries()].map(([key, list], gi) => {
    const [accountCode, currency] = key.split('|');
    const currencyCode = currency || baseCurrency;
    const isForeign = currencyCode.toUpperCase() !== baseCurrency.toUpperCase();

    const summary: Partial<Record<SummaryKind, CashBookRow>> = {};
    const entries: CashBookEntry[] = [];

    list.forEach((row, i) => {
      const kind = summaryKind(row);
      const hasVoucherNo = !!(row.receiptVoucherNo || row.paymentVoucherNo);
      if (kind && !hasVoucherNo) {
        summary[kind] = row;
        return;
      }
      const receipt = num(row.receiptAmountLC ?? row.receiptAmount);
      const payment = num(row.paymentAmountLC ?? row.paymentAmount);
      if (!hasVoucherNo && !receipt && !payment) {
        return; // dòng tiêu đề / cộng nhóm khác
      }
      const direction = row.receiptVoucherNo || receipt ? 'in' : 'out';
      const code = row.voucherCode as VoucherCode | undefined;
      entries.push({
        key: `${gi}:${i}:${row.voucherOrderId ?? row.id ?? ''}`,
        date: (row.postingDate || row.voucherDate || '').slice(0, 10),
        voucherNo:
          (direction === 'in' ? row.receiptVoucherNo : row.paymentVoucherNo) ??
          '',
        direction,
        description: row.description ?? '',
        partnerName: row.partnerName,
        amount: direction === 'in' ? receipt : payment,
        balance: num(row.balanceAmountLC ?? row.balanceAmount),
        foreignAmount: isForeign
          ? num(direction === 'in' ? row.receiptAmount : row.paymentAmount)
          : undefined,
        foreignBalance: isForeign ? num(row.balanceAmount) : undefined,
        voucher:
          code && VOUCHER_TYPES[code] && row.voucherOrderId
            ? { id: row.voucherOrderId, code }
            : undefined,
      });
    });

    const sumIn = entries
      .filter(e => e.direction === 'in')
      .reduce((s, e) => s + e.amount, 0);
    const sumOut = entries
      .filter(e => e.direction === 'out')
      .reduce((s, e) => s + e.amount, 0);

    const opening = num(
      summary.opening?.balanceAmountLC ?? summary.opening?.balanceAmount,
    );
    const totalReceipt = summary.movement
      ? num(summary.movement.receiptAmountLC ?? summary.movement.receiptAmount)
      : sumIn;
    const totalPayment = summary.movement
      ? num(summary.movement.paymentAmountLC ?? summary.movement.paymentAmount)
      : sumOut;
    const closing = summary.closing
      ? num(summary.closing.balanceAmountLC ?? summary.closing.balanceAmount)
      : opening + totalReceipt - totalPayment;

    // Nhóm các dòng liên tiếp cùng ngày (giữ thứ tự server trả về)
    const sections: CashBookSection[] = [];
    for (const e of entries) {
      const last = sections[sections.length - 1];
      if (last && last.title === e.date) {
        last.data.push(e);
      } else {
        sections.push({ title: e.date, data: [e] });
      }
    }

    return {
      key,
      accountCode,
      currencyCode,
      isForeign,
      opening,
      totalReceipt,
      totalPayment,
      closing,
      entryCount: entries.length,
      sections,
    };
  });
};
