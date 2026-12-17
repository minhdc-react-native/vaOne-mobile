/**
 * Snapshot dashboard phân hệ — phần thuần (không React), dùng chung mọi phân hệ.
 *
 * Mỗi dashboard = 1 API trả cả khối dữ liệu đã tính sẵn và lưu ở server
 * (bảng DashboardSnapshot theo Tenant + ĐVCS + phân hệ + năm):
 *   GET  /api/app/dashboard/<phân hệ>?year=          -> snapshot đang lưu
 *        (quá 24h thì server tự tính lại ở lần mở đầu tiên)
 *   POST /api/app/dashboard/<phân hệ>/refresh?year=  -> tính lại ngay, trả bản mới
 * Nếu tính lâu, server trả bản cũ kèm `status: 'refreshing'` và chạy job nền;
 * client tự hỏi lại tới khi `status = 'ready'`.
 * Giống web: vaOnline2026 `src/shared/components/charts/dashboardSnapshot.ts`.
 */

export interface DashboardSnapshot<T> {
  /** Thời điểm server tính số liệu (ISO 8601, có múi giờ) */
  generatedAt: string;
  /** Người bấm làm mới gần nhất (không có = server tự tính) */
  generatedBy?: string | null;
  year: number;
  /** Đổi cấu trúc `data` thì tăng — server bỏ snapshot cũ và tính lại */
  schemaVersion: number;
  /** `refreshing`: đang có job tính lại, `data` vẫn là bản cũ */
  status: 'ready' | 'refreshing';
  data: T;
}

/** Snapshot cũ hơn mức này được coi là đã cũ (server tự tính lại khi mở) */
export const SNAPSHOT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** Chu kỳ hỏi lại khi server đang tính lại (`status = 'refreshing'`) */
export const SNAPSHOT_POLL_MS = 3000;

export const isSnapshotStale = (
  generatedAt: string,
  now: number = Date.now(),
  maxAgeMs: number = SNAPSHOT_MAX_AGE_MS,
) => {
  const time = Date.parse(generatedAt);
  return Number.isNaN(time) || now - time > maxAgeMs;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO -> "HH:mm dd/MM/yyyy" theo giờ máy */
export const formatSnapshotTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(
    d.getMonth() + 1,
  )}/${d.getFullYear()}`;
};

export interface DashboardSourceLike<T> {
  get: (orgUnitId: string, year: number) => Promise<DashboardSnapshot<T>>;
  refresh: (orgUnitId: string, year: number) => Promise<DashboardSnapshot<T>>;
}

const wait = (ms: number) =>
  new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Nguồn MẪU giả lập server: giữ snapshot trong bộ nhớ theo ĐVCS + năm,
 * quá 24h tự tính lại khi đọc; làm mới mất ~1,2 giây.
 */
export const createSampleSource = <T>(
  build: (year: number, today: Date) => T,
  schemaVersion = 1,
): DashboardSourceLike<T> => {
  const store = new Map<string, DashboardSnapshot<T>>();
  const make = (year: number): DashboardSnapshot<T> => ({
    generatedAt: new Date().toISOString(),
    year,
    schemaVersion,
    status: 'ready',
    data: build(year, new Date()),
  });
  return {
    get: async (orgUnitId, year) => {
      await wait(300);
      const key = `${orgUnitId}:${year}`;
      const saved = store.get(key);
      if (saved && !isSnapshotStale(saved.generatedAt)) {
        return saved;
      }
      const snapshot = make(year);
      store.set(key, snapshot);
      return snapshot;
    },
    refresh: async (orgUnitId, year) => {
      await wait(1200);
      const snapshot = make(year);
      store.set(`${orgUnitId}:${year}`, snapshot);
      return snapshot;
    },
  };
};
