/**
 * Bám theo web vaOnline2026:
 * - src/api/types/fixedAssetVoucher.types.ts (chứng từ tài sản / công cụ)
 * - src/api/types/fixedAssetTools.types.ts   (sổ tài sản / công cụ — Ghi tăng)
 * Chỉ các trường app hiển thị. type: 1 tài sản cố định, 2 công cụ dụng cụ.
 */

import type { DocumentReference } from './document';

interface AssetLineBase {
  id: string;
  ord?: number;
  fixedAssetCode?: string | null;
  fixedAssetName?: string | null;
}

/** Điều chuyển (DCT / DCC) */
export interface AssetTransferLine extends AssetLineBase {
  fromDepartmentCode?: string | null;
  toDepartmentCode?: string | null;
  quantity?: number | null;
  transferQuantity?: number | null;
  allocationPercent?: number | null;
  expenseAccountCode?: string | null;
  description?: string | null;
}

/** Đánh giá lại / điều chỉnh (DGT / DGC) */
export interface AssetRevaluationLine extends AssetLineBase {
  departmentCode?: string | null;
  remainingValueBefore?: number | null;
  remainingValueAfter?: number | null;
  remainingValueDifference?: number | null;
  remainingMonthsBefore?: number | null;
  remainingMonthsAfter?: number | null;
  monthlyAmountAfter?: number | null;
  note?: string | null;
}

/** Ghi giảm (GGT / GGC) */
export interface AssetLiquidationLine extends AssetLineBase {
  departmentCode?: string | null;
  originalCost?: number | null;
  accumulatedDepreciation?: number | null;
  remainingValue?: number | null;
  quantity?: number | null;
  decreaseQuantity?: number | null;
  note?: string | null;
}

/** Kiểm kê (KKT / KKC) */
export interface AssetInventoryLine extends AssetLineBase {
  departmentCode?: string | null;
  remainingValue?: number | null;
  accountingQuantity?: number | null;
  countedQuantity?: number | null;
  differenceQuantity?: number | null;
  note?: string | null;
}

export interface FixedAssetVoucher {
  id: string;
  type: 1 | 2;
  voucherCode: string;
  voucherNo: string;
  voucherDate: string;
  inventoryDate?: string | null;
  partnerCode?: string | null;
  partnerName?: string | null;
  handoverPerson?: string | null;
  receiverPerson?: string | null;
  minutesNo?: string | null;
  minutesDate?: string | null;
  reason?: string | null;
  conclusion?: string | null;
  totalAmount?: number | null;
  userNewCode?: string | null;
  dateNew?: string | null;
  transferDetails?: AssetTransferLine[];
  revaluationDetails?: AssetRevaluationLine[];
  liquidationDetails?: AssetLiquidationLine[];
  inventoryDetails?: AssetInventoryLine[];
  /** Chứng từ tham chiếu */
  referenceIds?: DocumentReference[] | null;
}

/** 1 tài sản / công cụ trong sổ (web: IFixedAssetTools) */
export interface FixedAsset {
  id: string;
  type: 1 | 2;
  voucherCode?: string | null;
  voucherNo?: string | null;
  voucherDate?: string | null;
  code: string;
  name: string;
  departmentCode?: string | null;
  isNotDepreciated?: boolean;
  description?: string | null;
  originalCostAccountCode?: string | null;
  originalCost?: number | null;
  depreciationAccountCode?: string | null;
  depreciableValue?: number | null;
  depreciationStartDate?: string | null;
  usefulLifeMonths?: number | null;
  monthlyDepreciation?: number | null;
  remainingValue?: number | null;
  accumulatedDepreciation?: number | null;
  manufacturer?: string | null;
  serialNo?: string | null;
  countryOfOrigin?: string | null;
  manufactureYear?: number | null;
  supplierCode?: string | null;
  quantity?: number | null;
  price?: number | null;
  unitCode?: string | null;
  note?: string | null;
  userNewCode?: string | null;
  dateNew?: string | null;
  /** Chứng từ tham chiếu */
  referenceIds?: DocumentReference[] | null;
}

export interface Page<T> {
  total: number;
  pos: number;
  data: T[];
}
