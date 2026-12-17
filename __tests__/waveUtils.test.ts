import { wavePath, waveLayout } from '../src/utils/waveUtils';

describe('wavePath', () => {
  it('vẽ 1 chu kỳ: lõm xuống rồi nhô lên, khép kín lên mép trên', () => {
    expect(wavePath(60, 100, 20, 1)).toBe(
      'M0,100 C10,120 20,120 30,100 C40,80 50,80 60,100 V0 H0 Z',
    );
  });

  it('nối nhiều chu kỳ liền nhau, kết thúc ở x = period * periods', () => {
    const d = wavePath(390, 112, 28, 2);
    expect(d.startsWith('M0,112 ')).toBe(true);
    expect(d).toContain(' 390,112 C');
    expect(d.endsWith(' 780,112 V0 H0 Z')).toBe(true);
    expect(d.match(/C/g)).toHaveLength(4);
  });

  it('amp âm thì đảo pha', () => {
    expect(wavePath(60, 100, -20, 1)).toBe(
      'M0,100 C10,80 20,80 30,100 C40,120 50,120 60,100 V0 H0 Z',
    );
  });

  it('làm tròn 1 chữ số thập phân', () => {
    expect(wavePath(100, 33.333, 10, 1)).toBe(
      'M0,33.3 C16.7,43.3 33.3,43.3 50,33.3 C66.7,23.3 83.3,23.3 100,33.3 V0 H0 Z',
    );
  });
});

describe('waveLayout', () => {
  const LAYERS = [
    { base: 0.79, amp: 0.17 },
    { base: 0.705, amp: -0.14 },
    { base: 0.59, amp: 0.15 },
  ];
  const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

  it('không truyền biên độ -> đúng tỉ lệ bản thiết kế', () => {
    const r = waveLayout(200, LAYERS);
    LAYERS.forEach((l, i) => {
      near(r[i].baseY, 200 * l.base);
      near(r[i].amp, 200 * l.amp);
    });
  });

  it('truyền biên độ = 15% chiều cao -> giống mặc định', () => {
    expect(waveLayout(200, LAYERS, 30)).toEqual(waveLayout(200, LAYERS));
  });

  it('biên độ độc lập chiều cao: cùng biên độ, sóng neo mép dưới', () => {
    const a = waveLayout(150, LAYERS, 12);
    const b = waveLayout(300, LAYERS, 12);
    near(a[2].amp, 12);
    near(b[2].amp, 12);
    a.forEach((l, i) => {
      near(l.amp, b[i].amp);
      near(150 - l.baseY, 300 - b[i].baseY);
    });
  });

  it('giới hạn biên độ để đỉnh sóng không vượt mép trên', () => {
    const r = waveLayout(100, LAYERS, 1000);
    r.forEach(l =>
      expect(l.baseY - 0.75 * Math.abs(l.amp)).toBeGreaterThanOrEqual(-1e-9),
    );
    expect(
      Math.min(...r.map(l => l.baseY - 0.75 * Math.abs(l.amp))),
    ).toBeCloseTo(0, 6);
  });

  it('biên độ 0 -> sóng phẳng ở mép dưới', () => {
    waveLayout(100, LAYERS, 0).forEach(l => {
      near(l.baseY, 100);
      near(l.amp, 0);
    });
  });
});
