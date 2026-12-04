/** Bám theo web vaOnline2026: src/api/types/categories/account.types.ts */

/** Tính chất tài khoản: 1 Dư nợ, 2 Dư có, 3 Lưỡng tính, 4 Không có số dư */
export type AccountType = 1 | 2 | 3 | 4;
export const ACCOUNT_TYPES: AccountType[] = [1, 2, 3, 4];

/** Các cờ "Theo dõi chi tiết theo" (thứ tự giống form web) */
export const ACCOUNT_TRACK_FLAGS = [
  'isPartner',
  'isBankAccount',
  'isTrackCost',
  'isExpenseItem',
  'isContract',
  'isConstruction',
  'isCashFlow',
] as const;
export type AccountTrackFlag = (typeof ACCOUNT_TRACK_FLAGS)[number];

export interface Account {
  id: string;
  code: string;
  name: string;
  englishName?: string | null;
  parentId?: string | null;
  accountType: AccountType;
  /** Tài khoản hệ thống */
  isDefault: boolean;
  isForeignCurrency: boolean;
  isBankAccount: boolean;
  isPartner: boolean;
  partnerType: number | null;
  isTrackCost: boolean;
  isContract: boolean;
  isExpenseItem: boolean;
  isConstruction: boolean;
  isCashFlow: boolean;
  description?: string | null;
  isActive: boolean;
  /** Tài khoản chi tiết (không có tài khoản con) */
  isEndItem: boolean;
  children?: Account[];
  userNewCode?: string | null;
  dateNew?: string | null;
  userEditCode?: string | null;
  dateEdit?: string | null;
}

/** Mã tài khoản tối đa (web: ACCOUNT_FIELD_LEN.code) */
export const ACCOUNT_CODE_MAX_LENGTH = 30;
