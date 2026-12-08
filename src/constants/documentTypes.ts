import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BadgePercent,
  BriefcaseBusiness,
  ClipboardList,
  Coins,
  FilePenLine,
  FileText,
  IconType,
  PackageOpen,
  PackagePlus,
  Receipt,
  ReceiptText,
  Ship,
  ShoppingCart,
  Truck,
  Undo2,
  Factory,
  PackageCheck,
  PackageMinus,
  Puzzle,
  Unplug,
  Warehouse,
  ClipboardCheck,
  FileChartColumn,
  Hammer,
  SquareMinus,
  TrendingUp,
  Building2,
} from '@/theme/icons';
import { colors } from '@/theme';
import { voucherPermission } from '@/permissions/rules';

/**
 * Loại chứng từ dùng chung cho mọi phân hệ (mã giống web: voucherCode).
 * - `voucher`: chứng từ kế toán (API /api/app/voucher) — layoutCode voucher01/02 trên web
 * - `order`:   chứng từ hàng hóa (API /api/app/order)  — layoutCode order01 trên web
 * - `assetVoucher`: chứng từ tài sản / công cụ (API /api/app/fixed-asset-voucher) — web VOUCHER_ASSET_TOOLS
 * - `asset`:   sổ tài sản / công cụ — "Ghi tăng" GTT/GTC (API /api/app/fixed-asset-tools, lọc type)
 * Thêm mã mới: khai báo ở đây + tên ở i18n `documents.types.<MÃ>`.
 */
export type DocumentKind = 'voucher' | 'order' | 'assetVoucher' | 'asset';

export interface DocumentTypeConfig {
  code: string;
  kind: DocumentKind;
  titleKey: string;
  icon: IconType;
  color: string;
  tint: string;
  /** Chỉ voucher: tiền vào (thu) / ra (chi) -> dấu +/− trên số tiền */
  direction?: 'in' | 'out';
  /** Chỉ voucher: nhãn của contactName (Người nộp / Người nhận) */
  contactKey?: string;
  /** Chỉ asset / assetVoucher: 1 tài sản cố định, 2 công cụ dụng cụ (web: type) */
  assetType?: 1 | 2;
}

const def = (
  code: string,
  kind: DocumentKind,
  icon: IconType,
  color: string,
  tint: string,
  extra: Partial<DocumentTypeConfig> = {},
): DocumentTypeConfig => ({
  code,
  kind,
  titleKey: `documents.types.${code}`,
  icon,
  color,
  tint,
  ...extra,
});

const PAYER = 'documents.voucher.payer';
const RECEIVER = 'documents.voucher.receiver';

export const DOCUMENT_TYPES: Record<string, DocumentTypeConfig> = {
  // ---- Voucher: tiền mặt / ngân hàng
  PTT: def(
    'PTT',
    'voucher',
    ArrowDownLeft,
    colors.success,
    colors.successLight,
    { direction: 'in', contactKey: PAYER },
  ),
  PCT: def(
    'PCT',
    'voucher',
    ArrowUpRight,
    colors.primary,
    colors.primaryLight,
    { direction: 'out', contactKey: RECEIVER },
  ),
  GBC: def('GBC', 'voucher', ArrowDownLeft, colors.info, colors.infoLight, {
    direction: 'in',
    contactKey: PAYER,
  }),
  GBN: def(
    'GBN',
    'voucher',
    ArrowUpRight,
    colors.warning,
    colors.warningLight,
    { direction: 'out', contactKey: RECEIVER },
  ),
  // ---- Voucher: mua hàng - phải trả
  VPI: def('VPI', 'voucher', ReceiptText, colors.info, colors.infoLight),
  BCN: def('BCN', 'voucher', ArrowLeftRight, colors.purple, colors.purpleLight),
  CLT: def('CLT', 'voucher', ArrowLeftRight, colors.purple, colors.purpleLight),

  // ---- Order: mua hàng
  DMH: def('DMH', 'order', ShoppingCart, colors.warning, colors.warningLight),
  HDM: def('HDM', 'order', FilePenLine, colors.primary, colors.primaryLight),
  PNH: def('PNH', 'order', PackagePlus, colors.info, colors.infoLight),
  PNK: def('PNK', 'order', Ship, colors.info, colors.infoLight),
  NXT: def('NXT', 'order', PackageOpen, colors.info, colors.infoLight),
  PCP: def('PCP', 'order', Coins, colors.info, colors.infoLight),
  MDV: def(
    'MDV',
    'order',
    BriefcaseBusiness,
    colors.success,
    colors.successLight,
  ),
  PMH: def('PMH', 'order', Truck, colors.success, colors.successLight),
  PMK: def('PMK', 'order', Ship, colors.success, colors.successLight),
  XTL: def('XTL', 'order', Undo2, colors.purple, colors.purpleLight),
  GHM: def('GHM', 'order', BadgePercent, colors.success, colors.successLight),

  // ---- Order: bán hàng
  PBG: def('PBG', 'order', FileText, colors.info, colors.infoLight),
  DBH: def('DBH', 'order', ClipboardList, colors.warning, colors.warningLight),
  HDB: def('HDB', 'order', FilePenLine, colors.primary, colors.primaryLight),
  PBH: def('PBH', 'order', Receipt, colors.success, colors.successLight),
  PDV: def(
    'PDV',
    'order',
    BriefcaseBusiness,
    colors.success,
    colors.successLight,
  ),
  PXK: def('PXK', 'order', Ship, colors.success, colors.successLight),
  PTL: def('PTL', 'order', Undo2, colors.purple, colors.purpleLight),
  GHB: def('GHB', 'order', BadgePercent, colors.warning, colors.warningLight),
  // ---- Order: kho
  LSX: def('LSX', 'order', Factory, colors.warning, colors.warningLight),
  LRP: def('LRP', 'order', Puzzle, colors.purple, colors.purpleLight),
  TDO: def('TDO', 'order', Unplug, colors.purple, colors.purpleLight),
  PXH: def('PXH', 'order', PackageMinus, colors.primary, colors.primaryLight),
  NKH: def('NKH', 'order', PackageCheck, colors.info, colors.infoLight),
  PDC: def('PDC', 'order', Warehouse, colors.success, colors.successLight),
  // ---- Tài sản cố định (type 1) / công cụ dụng cụ (type 2)
  GTT: def('GTT', 'asset', Building2, colors.info, colors.infoLight, {
    assetType: 1,
  }),
  DCT: def(
    'DCT',
    'assetVoucher',
    ArrowLeftRight,
    colors.success,
    colors.successLight,
    { assetType: 1 },
  ),
  DGT: def(
    'DGT',
    'assetVoucher',
    TrendingUp,
    colors.warning,
    colors.warningLight,
    { assetType: 1 },
  ),
  GGT: def(
    'GGT',
    'assetVoucher',
    SquareMinus,
    colors.primary,
    colors.primaryLight,
    { assetType: 1 },
  ),
  KKT: def(
    'KKT',
    'assetVoucher',
    ClipboardCheck,
    colors.purple,
    colors.purpleLight,
    { assetType: 1 },
  ),
  PTS: def(
    'PTS',
    'voucher',
    FileChartColumn,
    colors.textSecondary,
    colors.background,
  ),
  GTC: def('GTC', 'asset', Hammer, colors.info, colors.infoLight, {
    assetType: 2,
  }),
  DCC: def(
    'DCC',
    'assetVoucher',
    ArrowLeftRight,
    colors.success,
    colors.successLight,
    { assetType: 2 },
  ),
  DGC: def(
    'DGC',
    'assetVoucher',
    TrendingUp,
    colors.warning,
    colors.warningLight,
    { assetType: 2 },
  ),
  GGC: def(
    'GGC',
    'assetVoucher',
    SquareMinus,
    colors.primary,
    colors.primaryLight,
    { assetType: 2 },
  ),
  KKC: def(
    'KKC',
    'assetVoucher',
    ClipboardCheck,
    colors.purple,
    colors.purpleLight,
    { assetType: 2 },
  ),
  PCC: def(
    'PCC',
    'voucher',
    FileChartColumn,
    colors.textSecondary,
    colors.background,
  ),
  // ---- Voucher: bán hàng
  VSI: def('VSI', 'voucher', ReceiptText, colors.info, colors.infoLight),
};

export const getDocumentType = (code?: string | null) =>
  code ? DOCUMENT_TYPES[code] : undefined;

/** Mã có màn chi tiết trên mobile (báo cáo dùng để biết dòng nào mở được) */
export const hasDocumentDetail = (code?: string | null) =>
  !!getDocumentType(code);

/**
 * Mã web KHÔNG có quyền backend (không thuộc VOUCHER_PERMISSION_CODES trong
 * web core/permissions/permissionRules.ts) -> web luôn cho xem; server vẫn kiểm tra khi thao tác.
 */
const NO_BACKEND_PERMISSION = new Set(['CLT', 'PTS', 'PCC']);

/** Quyền theo mã chứng từ — web dùng chung VaOneApi.Vouchers.{code}.* cho mọi loại */
export const documentViewPermission = (code: string) =>
  NO_BACKEND_PERMISSION.has(code) ? undefined : voucherPermission(code, 'View');
export const documentDeletePermission = (code: string) =>
  NO_BACKEND_PERMISSION.has(code)
    ? undefined
    : voucherPermission(code, 'Delete');

/** Dấu số tiền theo hướng thu/chi: + / − / không dấu */
export const directionSign = (direction?: 'in' | 'out') =>
  direction === 'in' ? '+' : direction === 'out' ? '−' : '';

const LIST_ROUTE = {
  voucher: 'VoucherList',
  order: 'OrderList',
  assetVoucher: 'AssetVoucherList',
  asset: 'AssetList',
} as const;
const DETAIL_ROUTE = {
  voucher: 'VoucherDetail',
  order: 'OrderDetail',
  assetVoucher: 'AssetVoucherDetail',
  asset: 'AssetDetail',
} as const;

/** Route danh sách / chi tiết (trong stack phân hệ) theo loại chứng từ của mã */
export const documentListRoute = (code: string) =>
  LIST_ROUTE[getDocumentType(code)?.kind ?? 'voucher'];
export const documentDetailRoute = (code: string) =>
  DETAIL_ROUTE[getDocumentType(code)?.kind ?? 'voucher'];

/**
 * Voucher sinh từ order (có `orderInfo`) thì mở màn order của chứng từ gốc —
 * web: voucherPage.tsx dùng OrderForm với id = orderInfo.id. Trả về `undefined`
 * nếu không có order hoặc mã order chưa khai báo trên mobile.
 */
export const linkedOrderParams = (
  orderInfo?: {
    id?: string;
    voucherCode?: string;
  } | null,
) =>
  orderInfo?.id &&
  orderInfo.voucherCode &&
  getDocumentType(orderInfo.voucherCode)?.kind === 'order'
    ? { id: orderInfo.id, code: orderInfo.voucherCode }
    : undefined;
