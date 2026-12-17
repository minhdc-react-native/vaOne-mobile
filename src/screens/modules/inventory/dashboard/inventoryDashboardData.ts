/**
 * Dashboard Hàng tồn kho: kiểu dữ liệu + DỮ LIỆU MẪU.
 *
 * Chưa có API. Đề xuất (snapshot, xem `@/components/dashboard/dashboardSnapshot.ts`):
 *   GET  /api/app/dashboard/inventory?year=
 *   POST /api/app/dashboard/inventory/refresh?year=
 * Giá trị tồn = dư Nợ các TK 152, 153, 155, 156 (theo giá vốn đã tính).
 * Vòng quay = giá vốn hàng xuất 12 tháng gần nhất / tồn bình quân.
 * Giống web: vaOnline2026 `src/features/inventory/dashboard/inventoryDashboardData.ts`.
 */
import { createSampleSource } from '@/components/dashboard/dashboardSnapshot';
import {
  DashboardAlert,
  isoAddDays,
  sampleMonthPairs,
  sampleYearFactor,
} from '@/components/dashboard/dashboardUtils';

/** Tuổi tồn kho theo số ngày kể từ lần nhập gần nhất, theo giá trị */
export interface StockAgeBuckets {
  d0_30: number;
  d31_90: number;
  d91_180: number;
  d181_365: number;
  over365: number;
}

export const STOCK_AGE_KEYS: (keyof StockAgeBuckets)[] = [
  'd0_30',
  'd31_90',
  'd91_180',
  'd181_365',
  'over365',
];

export interface InventoryDashboardData {
  /** yyyy-MM-dd */
  asOf: string;
  /** Tổng giá trị tồn hiện tại / đầu tháng */
  stockValue: number;
  openingStockValue: number;
  /** Tồn theo tài khoản: 152 NVL, 153 CCDC, 155 thành phẩm, 156 hàng hóa */
  byAccount: { account: string; value: number }[];
  /** Nhập kho tháng này / tháng trước + số phiếu */
  receipt: number;
  prevReceipt: number;
  receiptCount: number;
  /** Xuất kho tháng này / tháng trước + số phiếu */
  issue: number;
  prevIssue: number;
  issueCount: number;
  /** Vòng quay hàng tồn kho (lần / năm) và số ngày tồn bình quân */
  turnover: number;
  stockDays: number;
  /** 12 tháng của năm: giá trị nhập / xuất */
  monthly: { year: number; month: number; receipt: number; issue: number }[];
  /** Tồn theo kho */
  byWarehouse: {
    code: string;
    name: string;
    value: number;
    itemCount: number;
  }[];
  /** Mặt hàng tồn giá trị lớn nhất */
  topItems: {
    code: string;
    name: string;
    unit: string;
    quantity: number;
    value: number;
  }[];
  stockAge: StockAgeBuckets;
  alerts: DashboardAlert[];
}

/** Nhập / xuất mẫu theo tháng (triệu đồng) */
const SAMPLE_MONTHLY: [number, number][] = [
  [3_260, 3_480],
  [2_140, 2_360],
  [3_820, 3_640],
  [3_540, 3_710],
  [4_060, 3_880],
  [3_720, 3_950],
  [3_980, 3_760],
  [4_310, 4_120],
  [3_640, 3_820],
  [4_720, 4_480],
  [4_280, 4_510],
  [3_360, 3_190],
];

export const buildSampleInventoryDashboard = (
  today = new Date(),
  year = today.getFullYear(),
): InventoryDashboardData => {
  const f = sampleYearFactor(year);
  const monthly = sampleMonthPairs(year, today, SAMPLE_MONTHLY).map(m => ({
    year: m.year,
    month: m.month,
    receipt: m.a,
    issue: m.b,
  }));
  const cur = today.getMonth();
  const [receipt, issue] = SAMPLE_MONTHLY[cur];
  const [prevReceipt, prevIssue] = SAMPLE_MONTHLY[(cur + 11) % 12];
  const byAccount = [
    { account: '152', value: 3_846_200_000 },
    { account: '153', value: 412_800_000 },
    { account: '155', value: 2_184_600_000 },
    { account: '156', value: 2_965_400_000 },
  ];
  const stockValue = byAccount.reduce((s, a) => s + a.value, 0);
  const stockAge: StockAgeBuckets = {
    d0_30: 4_126_000_000,
    d31_90: 2_874_000_000,
    d91_180: 1_386_000_000,
    d181_365: 642_000_000,
    over365: 381_000_000,
  };
  return {
    asOf: isoAddDays(today, 0),
    stockValue,
    openingStockValue: stockValue - 168_000_000,
    byAccount,
    receipt: receipt * 1e6,
    prevReceipt: prevReceipt * 1e6,
    receiptCount: 74,
    issue: issue * 1e6,
    prevIssue: prevIssue * 1e6,
    issueCount: 131,
    turnover: Math.round(4.8 * f * 10) / 10,
    stockDays: Math.round(365 / (4.8 * f)),
    monthly,
    byWarehouse: [
      {
        code: 'K01',
        name: 'Kho nguyên vật liệu',
        value: 3_846_200_000,
        itemCount: 412,
      },
      {
        code: 'K03',
        name: 'Kho hàng hóa Hà Nội',
        value: 2_018_900_000,
        itemCount: 268,
      },
      {
        code: 'K02',
        name: 'Kho thành phẩm',
        value: 2_184_600_000,
        itemCount: 96,
      },
      {
        code: 'K04',
        name: 'Kho hàng hóa TP.HCM',
        value: 946_500_000,
        itemCount: 184,
      },
      {
        code: 'K05',
        name: 'Kho công cụ dụng cụ',
        value: 412_800_000,
        itemCount: 57,
      },
    ],
    topItems: [
      {
        code: 'VT0102',
        name: 'Thép cuộn cán nóng SS400',
        unit: 'Tấn',
        quantity: 86.4,
        value: 1_218_000_000,
      },
      {
        code: 'TP0007',
        name: 'Tủ điện công nghiệp TDC-200',
        unit: 'Cái',
        quantity: 142,
        value: 896_400_000,
      },
      {
        code: 'HH0315',
        name: 'Dây cáp điện CV 2.5mm²',
        unit: 'Cuộn',
        quantity: 1_260,
        value: 642_600_000,
      },
      {
        code: 'VT0218',
        name: 'Hạt nhựa PP Homo',
        unit: 'Kg',
        quantity: 18_500,
        value: 518_000_000,
      },
      {
        code: 'HH0422',
        name: 'Aptomat 3P 100A',
        unit: 'Cái',
        quantity: 380,
        value: 406_600_000,
      },
    ],
    stockAge,
    alerts: [
      {
        level: 'danger',
        key: 'negativeStock',
        params: { count: 3, warehouse: 'K03' },
      },
      { level: 'warning', key: 'belowMin', params: { count: 14 } },
      {
        level: 'warning',
        key: 'slowMoving',
        params: { count: 27, amount: '381 tr' },
      },
      {
        level: 'info',
        key: 'costNotCalculated',
        params: { month: today.getMonth() + 1 },
      },
    ],
  };
};

/** Nguồn MẪU (giả lập server). Khi có API: thay bằng 2 lời gọi `apiClient`. */
export const SAMPLE_INVENTORY_SOURCE = createSampleSource((year, today) =>
  buildSampleInventoryDashboard(today, year),
);
