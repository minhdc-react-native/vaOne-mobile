import {
  companyInitials,
  filterCompanies,
  findUnit,
  unitLabel,
} from '../src/utils/orgSelect';
import type { OrgGroup, OrgUnitDto } from '../src/types/auth';

const unit = (p: Partial<OrgUnitDto>): OrgUnitDto => ({
  id: p.code ?? 'x',
  tenantId: 't',
  code: 'X',
  name: 'Công ty CP Thương mại Minh An',
  taxCode: '0101234567',
  address: null,
  currencyCode: 'VND',
  accountingRegime: '200',
  startDate: null,
  status: 1,
  ...p,
});

const companies: OrgGroup[] = [
  {
    taxCode: '0101234567',
    companyName: 'Công ty CP Thương mại Minh An',
    units: [
      unit({ code: 'MA-HN', address: 'Hoàn Kiếm, Hà Nội' }),
      unit({ code: 'MA-HCM', name: 'Chi nhánh TP.HCM' }),
    ],
  },
  {
    taxCode: '0312345678',
    companyName: 'Công ty TNHH Kế toán Sao Việt',
    units: [
      unit({
        code: 'SV-01',
        name: 'Công ty TNHH Kế toán Sao Việt',
        taxCode: '0312345678',
      }),
    ],
  },
];

describe('companyInitials', () => {
  it('bỏ loại hình doanh nghiệp, lấy 2 từ cuối', () => {
    expect(companyInitials('Công ty CP Thương mại Minh An')).toBe('MA');
    expect(companyInitials('CÔNG TY TNHH MỘT THÀNH VIÊN ĐỨC LONG')).toBe('DL');
    expect(companyInitials('Vacom')).toBe('V');
  });
});

describe('unitLabel', () => {
  const name = 'Công ty CP Thương mại Minh An';
  it('trùng tên công ty -> địa chỉ', () => {
    expect(unitLabel(unit({ address: 'Hà Nội' }), name)).toBe('Hà Nội');
  });
  it('tên có tiền tố tên công ty -> phần còn lại', () => {
    expect(unitLabel(unit({ name: `${name} - Chi nhánh Đà Nẵng` }), name)).toBe(
      'Chi nhánh Đà Nẵng',
    );
  });
  it('tên khác hẳn -> giữ nguyên', () => {
    expect(unitLabel(unit({ name: 'Kho Bắc Ninh' }), name)).toBe('Kho Bắc Ninh');
  });
});

describe('filterCompanies', () => {
  it('không có từ khóa -> giữ tất cả', () => {
    const r = filterCompanies(companies, ' ');
    expect(r).toHaveLength(2);
    expect(r[0].visibleUnits).toHaveLength(2);
  });
  it('khớp mã / tên ĐVCS không dấu -> chỉ giữ dòng khớp', () => {
    const r = filterCompanies(companies, 'hcm');
    expect(r).toHaveLength(1);
    expect(r[0].visibleUnits.map(u => u.code)).toEqual(['MA-HCM']);
    expect(filterCompanies(companies, 'ha noi')[0].visibleUnits[0].code).toBe(
      'MA-HN',
    );
  });
  it('khớp tên công ty / MST -> giữ mọi ĐVCS của công ty', () => {
    expect(filterCompanies(companies, 'minh an')[0].visibleUnits).toHaveLength(2);
    const r = filterCompanies(companies, '0312');
    expect(r.map(c => c.taxCode)).toEqual(['0312345678']);
  });
});

describe('findUnit', () => {
  it('tìm theo id', () => {
    expect(findUnit(companies, 'SV-01')?.company.taxCode).toBe('0312345678');
    expect(findUnit(companies, 'nope')).toBeNull();
    expect(findUnit(companies, null)).toBeNull();
  });
});
