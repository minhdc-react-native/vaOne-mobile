/**
 * Hàm thuần dựng đường sóng SVG cho `WaveHeader`.
 *
 * Sóng tuần hoàn: mỗi chu kỳ dài `period` gồm 1 nửa lõm xuống (`baseY + amp`)
 * và 1 nửa nhô lên (`baseY - amp`), nối bằng cung Bézier bậc 3 có tiếp tuyến
 * liên tục ở chỗ nối. Vẽ `periods` chu kỳ liền nhau rồi khép kín lên mép trên
 * (y = 0), nên vùng tô là phần nằm TRÊN đường sóng.
 *
 * `amp` âm → đảo pha nửa chu kỳ (nhô lên trước, lõm xuống sau).
 */
export function wavePath(
  period: number,
  baseY: number,
  amp: number,
  periods = 2,
): string {
  const r = (n: number) => Math.round(n * 10) / 10;
  const down = r(baseY + amp);
  const up = r(baseY - amp);
  const y = r(baseY);
  let d = `M0,${y}`;
  for (let i = 0; i < periods; i++) {
    const x0 = i * period;
    const at = (f: number) => r(x0 + period * f);
    d +=
      ` C${at(1 / 6)},${down} ${at(1 / 3)},${down} ${at(1 / 2)},${y}` +
      ` C${at(2 / 3)},${up} ${at(5 / 6)},${up} ${at(1)},${y}`;
  }
  return `${d} V0 H0 Z`;
}

/** Hình dạng 1 lớp sóng theo bản thiết kế, tỉ lệ theo chiều cao tổng */
export interface WaveLayerShape {
  /** Đường giữa sóng */
  base: number;
  /** Biên độ (âm = đảo pha) */
  amp: number;
}

/** Biên độ lớp trước trong bản thiết kế (tỉ lệ chiều cao) — mốc quy đổi */
export const WAVE_DESIGN_AMP = 0.15;

/** Đỉnh thật của cung Bézier dùng trong `wavePath` = 0,75 × biên độ điều khiển */
const BEZIER_PEAK = 0.75;

/**
 * Tính đường giữa / biên độ (pt) của từng lớp trong khung cao `total`.
 *
 * - Không truyền `amplitude` → biên độ = `WAVE_DESIGN_AMP × total`: đúng bản
 *   thiết kế (biên độ tăng theo chiều cao).
 * - Có `amplitude` (pt, biên độ lớp trước) → sóng neo ở mép dưới khung, khoảng
 *   cách giữa các lớp và tới mép dưới co giãn theo biên độ, không theo chiều cao.
 *   Phần khung phía trên sóng là màu đặc.
 * - Biên độ bị giới hạn để đỉnh sóng cao nhất không vượt mép trên (y = 0).
 */
export function waveLayout(
  total: number,
  layers: readonly WaveLayerShape[],
  amplitude?: number,
): { baseY: number; amp: number }[] {
  const k = (amplitude ?? WAVE_DESIGN_AMP * total) / WAVE_DESIGN_AMP;
  // Lớp chạm mép trên khi total - k × ((1 - base) + 0,75|amp|) < 0
  const kMax = Math.min(
    ...layers.map(l => total / (1 - l.base + BEZIER_PEAK * Math.abs(l.amp))),
  );
  const s = Math.max(0, Math.min(k, kMax));
  return layers.map(l => ({ baseY: total - s * (1 - l.base), amp: s * l.amp }));
}
