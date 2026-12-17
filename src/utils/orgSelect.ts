import { removeDiacritics } from './accountTree';
import type { OrgGroup, OrgUnitDto } from '@/types/auth';

/** Hàm thuần cho màn Chọn đơn vị làm việc (thẻ công ty theo MST + lưới mã ĐVCS) */

const fold = (s?: string | null) =>
  removeDiacritics(s ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Tiền tố loại hình doanh nghiệp, bỏ đi khi lấy chữ viết tắt */
const LEGAL_PREFIX =
  /^(cong ty|cty)?\s*(co phan|cp|tnhh|trach nhiem huu han|dntn|doanh nghiep tu nhan)?\s*((mot|1) thanh vien|mtv)?\s*/;

/** "Công ty CP Thương mại Minh An" -> "MA" (2 chữ đầu của 2 từ cuối) */
export const companyInitials = (name: string): string => {
  const words = fold(name).replace(LEGAL_PREFIX, '').split(' ').filter(Boolean);
  const picked = words.length ? words.slice(-2) : fold(name).split(' ');
  return picked
    .map(w => w.charAt(0))
    .join('')
    .toUpperCase();
};

/**
 * Dòng phụ dưới mã ĐVCS: tên đơn vị nếu khác tên công ty (bỏ phần trùng ở đầu),
 * trùng hẳn thì dùng địa chỉ.
 */
export const unitLabel = (unit: OrgUnitDto, companyName: string): string => {
  const name = unit.name?.trim() ?? '';
  const company = companyName.trim();
  if (!name || fold(name) === fold(company)) {
    return unit.address?.trim() ?? '';
  }
  if (fold(name).startsWith(fold(company))) {
    const rest = name
      .slice(company.length)
      .replace(/^[\s\-–—:,.]+/, '')
      .trim();
    return rest || (unit.address?.trim() ?? '');
  }
  return name;
};

export interface CompanyView extends OrgGroup {
  /** ĐVCS hiển thị (đã lọc theo từ khóa) */
  visibleUnits: OrgUnitDto[];
}

/**
 * Lọc theo từ khóa (không dấu): khớp tên công ty / MST -> giữ mọi ĐVCS;
 * ngược lại chỉ giữ ĐVCS khớp mã / tên / địa chỉ. Công ty không còn ĐVCS bị bỏ.
 */
export const filterCompanies = (
  companies: OrgGroup[],
  keyword: string,
): CompanyView[] => {
  const term = fold(keyword);
  if (!term) {
    return companies.map(c => ({ ...c, visibleUnits: c.units }));
  }
  const result: CompanyView[] = [];
  for (const c of companies) {
    const companyHit =
      fold(c.companyName).includes(term) || c.taxCode.includes(term);
    const visibleUnits = companyHit
      ? c.units
      : c.units.filter(u =>
          fold(`${u.code} ${u.name} ${u.address ?? ''}`).includes(term),
        );
    if (visibleUnits.length) {
      result.push({ ...c, visibleUnits });
    }
  }
  return result;
};

/** Tìm ĐVCS (kèm công ty) theo id */
export const findUnit = (
  companies: OrgGroup[],
  unitId: string | null | undefined,
): { company: OrgGroup; unit: OrgUnitDto } | null => {
  if (!unitId) {
    return null;
  }
  for (const company of companies) {
    const unit = company.units.find(u => u.id === unitId);
    if (unit) {
      return { company, unit };
    }
  }
  return null;
};
