/**
 * Dashboard Tài sản - công cụ: kiểu dữ liệu + DỮ LIỆU MẪU.
 *
 * Chưa có API. Đề xuất (snapshot, xem `@/components/dashboard/dashboardSnapshot.ts`):
 *   GET  /api/app/dashboard/assets?year=
 *   POST /api/app/dashboard/assets/refresh?year=
 * TSCĐ: nguyên giá = dư Nợ TK 211/213, hao mòn lũy kế = dư Có TK 214.
 * CCDC: giá trị chờ phân bổ = dư Nợ TK 242 (phần CCDC).
 * Khấu hao / phân bổ tháng theo bảng tính khấu hao (`/api/app/fixed-asset-tools`).
 * Giống web: vaOnline2026 `src/features/assets-tools/dashboard/assetsDashboardData.ts`.
 */
import { createSampleSource } from '@/components/dashboard/dashboardSnapshot';
import {
  DashboardAlert,
  isoAddDays,
  sampleMonthPairs,
  sampleYearFactor,
} from '@/components/dashboard/dashboardUtils';

export interface AssetsDashboardData {
  /** yyyy-MM-dd */
  asOf: string;
  /** TSCĐ: nguyên giá, hao mòn lũy kế (giá trị còn lại = hiệu) */
  originalCost: number;
  accumulatedDepreciation: number;
  /** Giá trị còn lại đầu năm (so sánh) */
  openingNetValue: number;
  /** Khấu hao TSCĐ tháng này / tháng trước */
  depreciation: number;
  prevDepreciation: number;
  /** Phân bổ CCDC tháng này / tháng trước */
  allocation: number;
  prevAllocation: number;
  /** CCDC: giá trị còn chờ phân bổ (TK 242) */
  toolsRemaining: number;
  /** 12 tháng của năm: khấu hao TSCĐ / phân bổ CCDC */
  monthly: {
    year: number;
    month: number;
    depreciation: number;
    allocation: number;
  }[];
  /** Nguyên giá theo nhóm (loại) tài sản */
  byGroup: { key: string; label: string; value: number }[];
  /** Số lượng theo tình trạng */
  status: {
    assetCount: number;
    depreciating: number;
    fullyDepreciatedInUse: number;
    pendingDisposal: number;
    toolCount: number;
    toolsAllocating: number;
    toolsDone: number;
  };
  /** Biến động trong năm */
  movements: {
    increaseCount: number;
    increaseValue: number;
    decreaseCount: number;
    decreaseValue: number;
  };
  /** Tài sản sắp hết khấu hao (6 tháng tới) */
  endingSoon: {
    code: string;
    name: string;
    /** yyyy-MM-dd */
    endDate: string;
    remaining: number;
  }[];
  alerts: DashboardAlert[];
}

/** Khấu hao / phân bổ mẫu theo tháng (triệu đồng) */
const SAMPLE_MONTHLY: [number, number][] = [
  [186, 42],
  [186, 38],
  [192, 47],
  [192, 45],
  [198, 51],
  [198, 49],
  [204, 46],
  [204, 53],
  [204, 48],
  [211, 56],
  [211, 52],
  [211, 44],
];

export const buildSampleAssetsDashboard = (
  today = new Date(),
  year = today.getFullYear(),
): AssetsDashboardData => {
  const f = sampleYearFactor(year);
  const monthly = sampleMonthPairs(year, today, SAMPLE_MONTHLY).map(m => ({
    year: m.year,
    month: m.month,
    depreciation: m.a,
    allocation: m.b,
  }));
  const cur = today.getMonth();
  const [depreciation, allocation] = SAMPLE_MONTHLY[cur];
  const [prevDepreciation, prevAllocation] = SAMPLE_MONTHLY[(cur + 11) % 12];
  const byGroup = [
    { key: 'building', label: 'Nhà cửa, vật kiến trúc', value: 8_640_000_000 },
    { key: 'machine', label: 'Máy móc, thiết bị', value: 6_182_000_000 },
    { key: 'vehicle', label: 'Phương tiện vận tải', value: 3_246_000_000 },
    { key: 'office', label: 'Thiết bị dụng cụ quản lý', value: 864_000_000 },
    { key: 'intangible', label: 'TSCĐ vô hình', value: 1_420_000_000 },
  ].map(g => ({ ...g, value: Math.round(g.value * f) }));
  const originalCost = byGroup.reduce((s, g) => s + g.value, 0);
  const accumulatedDepreciation = Math.round(originalCost * 0.384);
  return {
    asOf: isoAddDays(today, 0),
    originalCost,
    accumulatedDepreciation,
    openingNetValue:
      originalCost - accumulatedDepreciation + depreciation * 1e6 * cur,
    depreciation: depreciation * 1e6,
    prevDepreciation: prevDepreciation * 1e6,
    allocation: allocation * 1e6,
    prevAllocation: prevAllocation * 1e6,
    toolsRemaining: 486_300_000,
    monthly,
    byGroup,
    status: {
      assetCount: 148,
      depreciating: 121,
      fullyDepreciatedInUse: 23,
      pendingDisposal: 4,
      toolCount: 386,
      toolsAllocating: 214,
      toolsDone: 172,
    },
    movements: {
      increaseCount: 12,
      increaseValue: 2_164_000_000,
      decreaseCount: 3,
      decreaseValue: 418_000_000,
    },
    endingSoon: [
      {
        code: 'TS0021',
        name: 'Xe tải Hino 5 tấn 29C-468.12',
        endDate: isoAddDays(today, 24),
        remaining: 18_600_000,
      },
      {
        code: 'TS0047',
        name: 'Máy cắt CNC Plasma',
        endDate: isoAddDays(today, 71),
        remaining: 42_300_000,
      },
      {
        code: 'TS0063',
        name: 'Hệ thống máy chủ Dell R740',
        endDate: isoAddDays(today, 118),
        remaining: 26_800_000,
      },
      {
        code: 'TS0088',
        name: 'Xe ô tô Toyota Innova 30A-215.67',
        endDate: isoAddDays(today, 165),
        remaining: 61_400_000,
      },
    ],
    alerts: [
      {
        level: 'warning',
        key: 'depreciationNotRun',
        params: { month: today.getMonth() + 1 },
      },
      { level: 'warning', key: 'fullyDepreciatedInUse', params: { count: 23 } },
      { level: 'info', key: 'pendingDisposal', params: { count: 4 } },
    ],
  };
};

/** Nguồn MẪU (giả lập server). Khi có API: thay bằng 2 lời gọi `apiClient`. */
export const SAMPLE_ASSETS_SOURCE = createSampleSource((year, today) =>
  buildSampleAssetsDashboard(today, year),
);
