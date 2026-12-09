/** Bám theo web vaOnline2026: src/api/types/auth.types.ts, org-unit.types.ts */

export interface LoginPayload {
  /** Mã số thuế = tên tenant trên ABP */
  taxCode: string;
  /** Tên truy cập hoặc email */
  username: string;
  password: string;
}

/** Kết quả /connect/token (OpenIddict) */
export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope?: string;
}

export interface TokenState {
  tenantId: string;
  accessToken: string;
  refreshToken: string | null;
  /** epoch ms */
  expiresAt: number;
}

/** /api/abp/multi-tenancy/tenants/by-name/{name} */
export interface FindTenantResult {
  success: boolean;
  tenantId?: string | null;
  name?: string | null;
  normalizedName?: string | null;
  isActive?: boolean;
}

export interface Tenant {
  id: string;
  /** MST nhập lúc đăng nhập */
  taxCode: string;
  /** Tên công ty trả về từ API */
  name: string;
}

/** /api/account/my-profile */
export interface User {
  id: string;
  userName: string;
  name: string | null;
  surname?: string | null;
  email: string | null;
  phoneNumber?: string | null;
}

export interface LoginResult {
  token: TokenState;
  tenant: Tenant;
  user: User;
}

// ─── Công ty / Đơn vị cơ sở ────────────────────────────────────────────────

export const OrgUnitStatus = { Active: 1, Locked: 2 } as const;

/** /api/app/org-unit/my-list (chỉ lấy các trường app cần) */
export interface OrgUnitDto {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  taxCode: string;
  address: string | null;
  currencyCode: string;
  accountingRegime: string;
  /** Ngày khai báo ĐVCS (bắt đầu sử dụng) — giới hạn danh sách năm */
  startDate: string | null;
  status: number;
}

/** Nhóm ĐVCS theo MST = 1 công ty */
export interface OrgGroup {
  taxCode: string;
  companyName: string;
  units: OrgUnitDto[];
}

export interface Org {
  id: string;
  name: string;
  taxCode: string;
  orgUnitCount: number;
}

export interface Currency {
  id: string;
  code: string;
  name?: string;
  [key: string]: unknown;
}

export interface OrgUnit {
  id: string;
  name: string;
  code: string;
  address: string | null;
  taxCode: string;
  currencyCode: string;
  currency: Currency;
}
