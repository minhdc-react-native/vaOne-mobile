import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpenText,
  ClipboardCheck,
  Coins,
  FolderOpen,
  IconType,
  Landmark,
  Scale,
} from '@/theme/icons';
import { colors } from '@/theme';
import { PERMISSIONS, voucherPermission } from '@/permissions/rules';

/**
 * Cấu hình phân hệ Tiền mặt - tiền gửi, bám theo web:
 * vaOnline2026/src/features/cash-bank/cash-bank-config.ts
 */

export type VoucherCode = 'PTT' | 'PCT' | 'GBC' | 'GBN';

export interface VoucherTypeConfig {
  code: VoucherCode;
  titleKey: string;
  /** Tiền vào (thu) hay tiền ra (chi) */
  direction: 'in' | 'out';
  group: 'cash' | 'bank';
  icon: IconType;
  color: string;
  tint: string;
  /** Nhãn của trường contactName (Người nộp / Người nhận) */
  contactKey: string;
}

export const VOUCHER_TYPES: Record<VoucherCode, VoucherTypeConfig> = {
  PTT: {
    code: 'PTT',
    titleKey: 'cashBank.flows.cashReceipt',
    direction: 'in',
    group: 'cash',
    icon: ArrowDownLeft,
    color: colors.success,
    tint: colors.successLight,
    contactKey: 'cashBank.voucher.payer',
  },
  PCT: {
    code: 'PCT',
    titleKey: 'cashBank.flows.cashPayment',
    direction: 'out',
    group: 'cash',
    icon: ArrowUpRight,
    color: colors.primary,
    tint: colors.primaryLight,
    contactKey: 'cashBank.voucher.receiver',
  },
  GBC: {
    code: 'GBC',
    titleKey: 'cashBank.flows.bankCredit',
    direction: 'in',
    group: 'bank',
    icon: ArrowDownLeft,
    color: colors.info,
    tint: colors.infoLight,
    contactKey: 'cashBank.voucher.payer',
  },
  GBN: {
    code: 'GBN',
    titleKey: 'cashBank.flows.bankDebit',
    direction: 'out',
    group: 'bank',
    icon: ArrowUpRight,
    color: colors.warning,
    tint: colors.warningLight,
    contactKey: 'cashBank.voucher.receiver',
  },
};

export const VOUCHER_CODES = Object.keys(VOUCHER_TYPES) as VoucherCode[];

/** Quyền xem / xóa theo loại chứng từ (VaOneApi.Vouchers.{code}.*) */
export const voucherViewPermission = (code: VoucherCode) =>
  voucherPermission(code, 'View');
export const voucherDeletePermission = (code: VoucherCode) =>
  voucherPermission(code, 'Delete');

export interface ToolItem {
  id: string;
  titleKey: string;
  /** Không khai báo = luôn hiển thị (web chưa có quyền backend cho nghiệp vụ này) */
  permission?: string;
  icon: IconType;
  color: string;
  tint: string;
}

/** Nghiệp vụ khác trong luồng (web: renderType "other") */
export const TOOLS: Record<'cash' | 'bank' | 'other', ToolItem[]> = {
  cash: [
    {
      id: 'cashCount',
      titleKey: 'cashBank.flows.cashCount',
      icon: ClipboardCheck,
      color: colors.purple,
      tint: colors.purpleLight,
    },
  ],
  bank: [
    {
      id: 'bankReconcile',
      titleKey: 'cashBank.flows.bankReconcile',
      icon: Scale,
      color: colors.purple,
      tint: colors.purpleLight,
    },
  ],
  other: [
    {
      id: 'cashOutExchange',
      titleKey: 'cashBank.flows.cashOutExchange',
      permission: PERMISSIONS.CashOutExchange,
      icon: Coins,
      color: colors.success,
      tint: colors.successLight,
    },
  ],
};

export interface LinkItem {
  id: string;
  titleKey: string;
  permission?: string;
  icon: IconType;
}

export const REPORTS: LinkItem[] = [
  'cash-book-report',
  'cash-book-detail-report',
  'bank-deposit-book-report',
  'receipt-journal-report',
  'payment-journal-report',
  'debt-balance-report',
  'account-legal-detail-report',
  'trial-balance-report',
].map(id => ({
  id,
  titleKey: `cashBank.reports.${id}`,
  icon: id === 'bank-deposit-book-report' ? Landmark : BookOpenText,
}));

export const CATEGORIES: LinkItem[] = [
  'account',
  'bank',
  'bankAccount',
  'currency',
  'cashFlowItem',
  'defaultAccount',
].map(id => ({
  id,
  titleKey: `cashBank.categories.${id}`,
  icon: FolderOpen,
  permission: PERMISSIONS.Categories[id],
}));
