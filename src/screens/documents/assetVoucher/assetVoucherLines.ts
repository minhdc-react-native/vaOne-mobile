import type {
  AssetInventoryLine,
  AssetLiquidationLine,
  AssetRevaluationLine,
  AssetTransferLine,
  FixedAssetVoucher,
} from '@/types/fixedAsset';

/** Nghiệp vụ của chứng từ tài sản / công cụ theo 2 ký tự đầu mã (DCT/DCC, DGT/DGC...) */
export type AssetVoucherKind =
  | 'transfer'
  | 'revaluation'
  | 'liquidation'
  | 'inventory';

export const assetVoucherKind = (code: string): AssetVoucherKind => {
  switch (code.slice(0, 2)) {
    case 'DC':
      return 'transfer';
    case 'DG':
      return 'revaluation';
    case 'GG':
      return 'liquidation';
    default:
      return 'inventory';
  }
};

export type AssetVoucherLine =
  | { kind: 'transfer'; d: AssetTransferLine }
  | { kind: 'revaluation'; d: AssetRevaluationLine }
  | { kind: 'liquidation'; d: AssetLiquidationLine }
  | { kind: 'inventory'; d: AssetInventoryLine };

/** Lấy đúng mảng chi tiết theo nghiệp vụ (web: tabs của fixedAssetVoucherForm) */
export const assetVoucherLines = (v: FixedAssetVoucher): AssetVoucherLine[] => {
  switch (assetVoucherKind(v.voucherCode)) {
    case 'transfer':
      return (v.transferDetails ?? []).map(d => ({ kind: 'transfer', d }));
    case 'revaluation':
      return (v.revaluationDetails ?? []).map(d => ({
        kind: 'revaluation',
        d,
      }));
    case 'liquidation':
      return (v.liquidationDetails ?? []).map(d => ({
        kind: 'liquidation',
        d,
      }));
    default:
      return (v.inventoryDetails ?? []).map(d => ({ kind: 'inventory', d }));
  }
};
