import {
  agingOverdue,
  agingTotal,
  arcPath,
  compactNumber,
  daysUntil,
  defaultMonthIndex,
  donutArcs,
  foldSmallest,
  nearestIndex,
  niceRange,
  niceTicks,
  percentChange,
} from '../src/components/dashboard/dashboardUtils';
import {
  formatSnapshotTime,
  isSnapshotStale,
} from '../src/components/dashboard/dashboardSnapshot';
import { buildSampleCashBankDashboard } from '../src/screens/modules/cashBank/dashboard/cashBankDashboardData';
import { buildSamplePurchaseDashboard } from '../src/screens/modules/purchase/dashboard/purchaseDashboardData';
import { buildSampleSalesDashboard } from '../src/screens/modules/sales/dashboard/salesDashboardData';
import { buildSampleInventoryDashboard } from '../src/screens/modules/inventory/dashboard/inventoryDashboardData';
import { buildSampleAssetsDashboard } from '../src/screens/modules/assets/dashboard/assetsDashboardData';
import { buildSampleOverviewDashboard } from '../src/screens/modules/home/dashboard/overviewDashboardData';

const VI = { thousand: 'N', million: 'tr', billion: 'tỷ' };

describe('niceTicks', () => {
  it('chọn bước tròn và đỉnh ≥ max', () => {
    expect(niceTicks(4_960_000_000, 4)).toEqual([0, 2e9, 4e9, 6e9]);
    expect(niceTicks(87, 4)).toEqual([0, 25, 50, 75, 100]);
  });
  it('max ≤ 0 -> trục mặc định', () => {
    expect(niceTicks(0)).toEqual([0, 1]);
  });
});

describe('niceRange', () => {
  it('bao trọn khoảng, không bắt đầu từ 0', () => {
    const r = niceRange(5_900e6, 7_200e6, 3);
    expect(r[0]).toBeLessThanOrEqual(5_900e6);
    expect(r[r.length - 1]).toBeGreaterThanOrEqual(7_200e6);
    expect(r[0]).toBeGreaterThan(0);
  });
  it('min = max vẫn có khoảng', () => {
    const r = niceRange(100, 100);
    expect(r[0]).toBeLessThan(100);
    expect(r[r.length - 1]).toBeGreaterThan(100);
  });
});

describe('compactNumber', () => {
  it('rút gọn theo tỷ / triệu / nghìn', () => {
    expect(compactNumber(1_250_000_000, VI)).toBe('1,25 tỷ');
    expect(compactNumber(125_400_000, VI)).toBe('125 tr');
    expect(compactNumber(12_500_000, VI)).toBe('12,5 tr');
    expect(compactNumber(-3_000, VI)).toBe('-3 N');
    expect(compactNumber(950, VI)).toBe('950');
  });
  it('dùng dấu thập phân của tham số hệ thống', () => {
    expect(compactNumber(1_500_000, VI, '.')).toBe('1.5 tr');
  });
});

describe('percentChange', () => {
  it('tính % và null khi kỳ trước = 0', () => {
    expect(percentChange(110, 100)).toBeCloseTo(10);
    expect(percentChange(5, 0)).toBeNull();
  });
});

describe('donutArcs / arcPath', () => {
  it('cung phủ đủ vòng tròn theo tỷ lệ', () => {
    const arcs = donutArcs([1, 1, 2]);
    expect(arcs.map(a => a.fraction)).toEqual([0.25, 0.25, 0.5]);
    expect(arcs[0].startAngle).toBeCloseTo(-Math.PI / 2);
    expect(arcs[2].endAngle).toBeCloseTo((Math.PI * 3) / 2);
  });
  it('cung rỗng không có path', () => {
    const [a] = donutArcs([0, 5]);
    expect(arcPath(50, 50, 40, a.startAngle, a.endAngle)).toBe('');
  });
  it('cung 360° vẫn vẽ được', () => {
    const [a] = donutArcs([5]);
    expect(arcPath(50, 50, 40, a.startAngle, a.endAngle)).toMatch(/A.*A/);
  });
});

describe('nearestIndex', () => {
  it('chặn trong [0, count-1]', () => {
    expect(nearestIndex(-10, 100, 30)).toBe(0);
    expect(nearestIndex(100, 100, 30)).toBe(29);
    expect(nearestIndex(50, 100, 3)).toBe(1);
  });
});

describe('foldSmallest', () => {
  it('giữ N mục lớn nhất, gộp phần còn lại thành Khác', () => {
    const items = [1, 9, 3, 7, 2].map((v, i) => ({ key: `k${i}`, value: v }));
    const r = foldSmallest(items, 2, 'Khác');
    expect(r.map(x => x.value)).toEqual([9, 7, 6]);
    expect(r[2].key).toBe('other');
  });
  it('không gộp khi chỉ dư 1 mục', () => {
    const items = [1, 2, 3].map((v, i) => ({ key: `k${i}`, value: v }));
    expect(foldSmallest(items, 2, 'Khác')).toHaveLength(3);
  });
});

describe('dữ liệu mẫu dashboard tiền', () => {
  it('số dư ngày cuối = tổng số dư các tài khoản', () => {
    const d = buildSampleCashBankDashboard(new Date(2026, 11, 17));
    const sum = d.accounts.reduce((s, a) => s + a.balanceLocal, 0);
    expect(d.cashBalance + d.bankBalance).toBe(sum);
    expect(d.daily[d.daily.length - 1].balance).toBe(sum);
    expect(d.monthly).toHaveLength(12);
    expect(d.monthly[11]).toMatchObject({ year: 2026, month: 12 });
    const next = buildSampleCashBankDashboard(new Date(2026, 11, 17), 2027);
    expect(next.monthly.every(m => m.receipt === 0)).toBe(true);
    expect(d.daily[29].date).toBe('2026-12-17');
  });
});

describe('snapshot dashboard', () => {
  const now = Date.parse('2026-12-17T09:00:00Z');
  it('cũ khi quá 24 giờ hoặc thời điểm không hợp lệ', () => {
    expect(isSnapshotStale('2026-12-16T10:00:00Z', now)).toBe(false);
    expect(isSnapshotStale('2026-12-16T08:59:00Z', now)).toBe(true);
    expect(isSnapshotStale('abc', now)).toBe(true);
  });
  it('định dạng HH:mm dd/MM/yyyy theo giờ máy', () => {
    const d = new Date(2026, 11, 7, 8, 5);
    expect(formatSnapshotTime(d.toISOString())).toBe('08:05 07/12/2026');
    expect(formatSnapshotTime('abc')).toBe('');
  });
});

describe('dashboard phân hệ', () => {
  it('defaultMonthIndex: năm nay = tháng hiện tại, năm khác = tháng cuối có số', () => {
    const today = new Date(2026, 11, 17);
    const values = Array.from({ length: 12 }, (_, i) =>
      i < 9 ? [1, 2] : [0, 0],
    );
    expect(defaultMonthIndex(2026, values, today)).toBe(11);
    expect(defaultMonthIndex(2025, values, today)).toBe(8);
    expect(
      defaultMonthIndex(
        2027,
        values.map(() => [0, 0]),
        today,
      ),
    ).toBe(0);
  });
  it('tuổi nợ: tổng và phần quá hạn', () => {
    const a = { notDue: 10, d1_30: 5, d31_60: 3, d61_90: 1, over90: 1 };
    expect(agingTotal(a)).toBe(20);
    expect(agingOverdue(a)).toBe(10);
  });
  it('daysUntil đếm theo ngày lịch', () => {
    const today = new Date(2026, 11, 17, 22, 30);
    expect(daysUntil('2026-12-17', today)).toBe(0);
    expect(daysUntil('2026-12-19', today)).toBe(2);
    expect(daysUntil('2027-01-01', today)).toBe(15);
  });
  it('Trang chủ khớp số của từng phân hệ', () => {
    const today = new Date(2026, 11, 17);
    const o = buildSampleOverviewDashboard(today);
    const cash = buildSampleCashBankDashboard(today);
    const sales = buildSampleSalesDashboard(today);
    const purchase = buildSamplePurchaseDashboard(today);
    expect(o.cash.value).toBe(cash.cashBalance + cash.bankBalance);
    expect(o.receivable.value).toBe(sales.receivable);
    expect(o.receivable.overdue).toBe(agingOverdue(sales.aging));
    expect(o.payable.value).toBe(purchase.payable);
    expect(o.monthly).toHaveLength(12);
    expect(o.monthly[11].revenue).toBe(sales.monthly[11].revenue);
    expect(o.alerts[0].level).toBe('danger');
    expect(new Set(o.alerts.map(a => a.module)).size).toBe(5);
  });
  it('dữ liệu mẫu năm sau chưa có phát sinh', () => {
    const today = new Date(2026, 11, 17);
    for (const d of [
      buildSamplePurchaseDashboard(today, 2027).monthly.map(m => m.purchase),
      buildSampleSalesDashboard(today, 2027).monthly.map(m => m.revenue),
      buildSampleInventoryDashboard(today, 2027).monthly.map(m => m.receipt),
      buildSampleAssetsDashboard(today, 2027).monthly.map(m => m.depreciation),
    ]) {
      expect(d.every(v => v === 0)).toBe(true);
    }
  });
});
