import {
  BookOpenText,
  ClipboardCheck,
  Coins,
  FolderOpen,
  IconType,
  Landmark,
  Scale,
} from '@/theme/icons';
import { colors } from '@/theme';
import { PERMISSIONS } from '@/permissions/rules';
import {
  DOCUMENT_TYPES,
  DocumentTypeConfig,
  documentViewPermission,
} from '@/constants/documentTypes';

/**
 * Cấu hình phân hệ Tiền mặt - tiền gửi, bám theo web:
 * vaOnline2026/src/features/cash-bank/cash-bank-config.ts
 */

/** 4 loại voucher của phân hệ — cấu hình (tên, icon, màu...) ở registry chung */
export type VoucherCode = 'PTT' | 'PCT' | 'GBC' | 'GBN';
export const VOUCHER_CODES: VoucherCode[] = ['PTT', 'PCT', 'GBC', 'GBN'];

export const VOUCHER_TYPES = Object.fromEntries(
  VOUCHER_CODES.map(c => [c, DOCUMENT_TYPES[c]]),
) as Record<VoucherCode, DocumentTypeConfig>;

/** Quyền xem theo loại chứng từ (VaOneApi.Vouchers.{code}.View) */
export const voucherViewPermission = documentViewPermission;

export interface ToolItem {
  id: string;
  titleKey: string;
  /** Không khai báo = luôn hiển thị (web chưa có quyền backend cho nghiệp vụ này) */
  permission?: string;
  icon: IconType;
  color: string;
  tint: string;
  /** Màn công cụ trên mobile (screens/tools). Không có = "đang xây dựng" */
  route?: 'CashOutExchange';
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
      route: 'CashOutExchange',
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
  titleKey: `reports.titles.${id}`,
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
