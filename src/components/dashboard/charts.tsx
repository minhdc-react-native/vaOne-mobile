import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { colors } from '@/theme';
import {
  arcPath,
  donutArcs,
  nearestIndex,
  niceRange,
  niceTicks,
  pointX,
} from './dashboardUtils';

/**
 * Biểu đồ nhẹ cho dashboard phân hệ, vẽ bằng react-native-svg (không thêm thư viện).
 * Quy ước: nét mảnh, lưới nhạt, đầu cột bo 4px, khe 2px giữa các mảng màu;
 * chữ dùng màu chữ của theme (không dùng màu chuỗi).
 */

const AXIS_W = 44;
const X_LABEL_H = 20;
const TOP_PAD = 8;
const AXIS_FONT = 10;

/** Đo chiều rộng khung chứa (biểu đồ co theo màn hình) */
const useWidth = () => {
  const [width, setWidth] = useState(0);
  const onLayout = useCallback(
    (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width)),
    [],
  );
  return { width, onLayout };
};

/** Cột bo 2 góc trên, đáy phẳng trên trục */
const topRoundedBar = (x: number, y: number, w: number, h: number) => {
  if (h <= 0 || w <= 0) {
    return '';
  }
  const r = Math.min(4, w / 2, h);
  return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${
    x + w
  } ${y} ${x + w} ${y + r}V${y + h}Z`;
};

/** Lưới ngang + nhãn trục tung */
const YGrid: React.FC<{
  ticks: number[];
  y: (v: number) => number;
  width: number;
  format: (v: number) => string;
}> = ({ ticks, y, width, format }) => (
  <>
    {ticks.map((v, i) => (
      <React.Fragment key={v}>
        <Line
          x1={AXIS_W}
          x2={width}
          y1={y(v)}
          y2={y(v)}
          stroke={i === 0 ? colors.border : colors.divider}
          strokeWidth={1}
        />
        <SvgText
          x={AXIS_W - 6}
          y={y(v) + 3.5}
          fontSize={AXIS_FONT}
          fill={colors.textMuted}
          textAnchor="end"
        >
          {format(v)}
        </SvgText>
      </React.Fragment>
    ))}
  </>
);

/** Lớp trong suốt phủ vùng vẽ: chạm / kéo -> toạ độ x trong vùng vẽ */
const TouchLayer: React.FC<{
  onX: (x: number) => void;
  onEnd?: () => void;
  drag?: boolean;
}> = ({ onX, onEnd, drag }) => (
  <View
    style={styles.touch}
    onStartShouldSetResponder={() => true}
    onMoveShouldSetResponder={() => !!drag}
    // Kéo dọc để cuộn màn hình vẫn được: nhả quyền khi ScrollView xin
    onResponderTerminationRequest={() => true}
    onResponderGrant={(e: GestureResponderEvent) =>
      onX(e.nativeEvent.locationX)
    }
    onResponderMove={
      drag
        ? (e: GestureResponderEvent) => onX(e.nativeEvent.locationX)
        : undefined
    }
    onResponderRelease={onEnd}
    onResponderTerminate={onEnd}
  />
);

// ---------------------------------------------------------------------------

export interface ColumnDatum {
  label: string;
  values: number[];
}

/**
 * Cột nhóm (VD: Thu / Chi theo tháng). Chạm vào 1 nhóm để chọn
 * (giá trị chi tiết hiện ở phần đầu thẻ do màn cha vẽ).
 * Nhóm hẹp hơn `minColumnWidth` -> cuộn ngang: trục tung đứng yên,
 * vùng cột cuộn và tự cuộn tới nhóm đang chọn.
 */
export const GroupedColumnChart: React.FC<{
  data: ColumnDatum[];
  seriesColors: readonly string[];
  formatAxis: (v: number) => string;
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  height?: number;
  /** Chiều rộng tối thiểu 1 nhóm cột (px) */
  minColumnWidth?: number;
}> = memo(
  ({
    data,
    seriesColors,
    formatAxis,
    selectedIndex,
    onSelect,
    height = 180,
    minColumnWidth = 44,
  }) => {
    const { width, onLayout } = useWidth();
    const scrollRef = useRef<ScrollViewInstance>(null);
    const max = Math.max(0, ...data.flatMap(d => d.values));
    const ticks = useMemo(() => niceTicks(max, 4), [max]);
    const top = ticks[ticks.length - 1];
    const plotH = height - X_LABEL_H - TOP_PAD;
    const y = (v: number) => TOP_PAD + plotH - (v / top) * plotH;
    const viewW = Math.max(0, width - AXIS_W);
    const colW = data.length
      ? Math.max(viewW / data.length, minColumnWidth)
      : 0;
    const contentW = colW * data.length;
    const scrollable = contentW > viewW + 0.5;
    const series = data[0]?.values.length ?? 0;
    const groupW = Math.min(colW * 0.62, 18 * series);
    const barW = series ? (groupW - 2 * (series - 1)) / series : 0;

    // Đưa nhóm đang chọn vào giữa khung (lần đầu: không hiệu ứng)
    const scrolledOnce = useRef(false);
    useEffect(() => {
      if (!scrollable || selectedIndex == null) {
        return;
      }
      const x = Math.min(
        Math.max(0, colW * (selectedIndex + 0.5) - viewW / 2),
        contentW - viewW,
      );
      scrollRef.current?.scrollTo({ x, animated: scrolledOnce.current });
      scrolledOnce.current = true;
    }, [scrollable, selectedIndex, colW, viewW, contentW]);

    const plot = (
      <View style={{ width: contentW, height }}>
        <Svg width={contentW} height={height}>
          {ticks.map((v, i) => (
            <Line
              key={v}
              x1={0}
              x2={contentW}
              y1={y(v)}
              y2={y(v)}
              stroke={i === 0 ? colors.border : colors.divider}
              strokeWidth={1}
            />
          ))}
          {data.map((d, i) => {
            const cx = colW * i;
            const selected = i === selectedIndex;
            const gx = cx + (colW - groupW) / 2;
            return (
              <React.Fragment key={`${i}-${d.label}`}>
                {selected ? (
                  <Rect
                    x={cx + 2}
                    y={TOP_PAD - 4}
                    width={colW - 4}
                    height={plotH + 4}
                    rx={6}
                    fill={colors.background}
                  />
                ) : null}
                {d.values.map((v, k) => (
                  <Path
                    key={k}
                    d={topRoundedBar(
                      gx + k * (barW + 2),
                      y(v),
                      barW,
                      y(0) - y(v),
                    )}
                    fill={seriesColors[k]}
                    opacity={selectedIndex == null || selected ? 1 : 0.45}
                  />
                ))}
                <SvgText
                  x={cx + colW / 2}
                  y={height - 5}
                  fontSize={11}
                  fontWeight={selected ? '700' : '400'}
                  fill={selected ? colors.text : colors.textSecondary}
                  textAnchor="middle"
                >
                  {d.label}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
        {onSelect && colW > 0 ? (
          // Pressable (không dùng responder) để kéo cuộn ngang không bị tính là chạm chọn
          <Pressable
            style={styles.touch}
            onPress={e => {
              const i = Math.floor(e.nativeEvent.locationX / colW);
              if (i >= 0 && i < data.length) {
                onSelect(i);
              }
            }}
          />
        ) : null}
      </View>
    );

    return (
      <View style={[styles.row, { height }]} onLayout={onLayout}>
        {width > 0 ? (
          <>
            <Svg width={AXIS_W} height={height}>
              {ticks.map(v => (
                <SvgText
                  key={v}
                  x={AXIS_W - 6}
                  y={y(v) + 3.5}
                  fontSize={AXIS_FONT}
                  fill={colors.textMuted}
                  textAnchor="end"
                >
                  {formatAxis(v)}
                </SvgText>
              ))}
            </Svg>
            {scrollable ? (
              <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ width: viewW }}
              >
                {plot}
              </ScrollView>
            ) : (
              plot
            )}
          </>
        ) : null}
      </View>
    );
  },
);

// ---------------------------------------------------------------------------

/**
 * Đường + vùng mờ (VD: diễn biến số dư theo ngày). Chạm / kéo ngang để dò giá trị:
 * `onActiveChange(i)` khi đang chạm, `null` khi nhả tay.
 */
export const AreaLineChart: React.FC<{
  values: number[];
  color: string;
  formatAxis: (v: number) => string;
  /** Nhãn trục hoành (chỉ vài mốc) */
  xLabels: { index: number; label: string }[];
  activeIndex?: number | null;
  onActiveChange?: (index: number | null) => void;
  height?: number;
}> = memo(
  ({
    values,
    color,
    formatAxis,
    xLabels,
    activeIndex,
    onActiveChange,
    height = 170,
  }) => {
    const { width, onLayout } = useWidth();
    const ticks = useMemo(
      () => niceRange(Math.min(...values), Math.max(...values), 3),
      [values],
    );
    const lo = ticks[0];
    const hi = ticks[ticks.length - 1];
    const plotH = height - X_LABEL_H - TOP_PAD;
    const plotW = Math.max(0, width - AXIS_W - 6);
    const y = (v: number) => TOP_PAD + plotH - ((v - lo) / (hi - lo)) * plotH;
    const x = (i: number) => AXIS_W + pointX(i, values.length, plotW);

    const line = values
      .map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)
      .join('');
    const area = values.length
      ? `${line}L${x(values.length - 1)} ${y(lo)}L${x(0)} ${y(lo)}Z`
      : '';
    const active =
      activeIndex != null && activeIndex < values.length ? activeIndex : null;
    const last = values.length - 1;

    return (
      <View style={{ height }} onLayout={onLayout}>
        {width > 0 && values.length ? (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0.22} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <YGrid ticks={ticks} y={y} width={width} format={formatAxis} />
            <Path d={area} fill="url(#areaFill)" />
            <Path
              d={line}
              stroke={color}
              strokeWidth={2}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {xLabels.map(l => (
              <SvgText
                key={l.index}
                x={x(l.index)}
                y={height - 5}
                fontSize={AXIS_FONT}
                fill={colors.textMuted}
                textAnchor={
                  l.index === 0 ? 'start' : l.index === last ? 'end' : 'middle'
                }
              >
                {l.label}
              </SvgText>
            ))}
            {active != null ? (
              <Line
                x1={x(active)}
                x2={x(active)}
                y1={TOP_PAD}
                y2={y(lo)}
                stroke={colors.textMuted}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
            ) : null}
            {/* Điểm đang dò, hoặc điểm cuối (số dư hiện tại) */}
            <Circle
              cx={x(active ?? last)}
              cy={y(values[active ?? last])}
              r={5}
              fill={color}
              stroke={colors.surface}
              strokeWidth={2}
            />
          </Svg>
        ) : null}
        {onActiveChange && plotW > 0 ? (
          <TouchLayer
            drag
            onX={px =>
              onActiveChange(nearestIndex(px - AXIS_W, plotW, values.length))
            }
            onEnd={() => onActiveChange(null)}
          />
        ) : null}
      </View>
    );
  },
);

// ---------------------------------------------------------------------------

/**
 * Biểu đồ vành khăn (cơ cấu). Chạm vào cung hoặc dòng chú thích để chọn;
 * nội dung giữa vòng (`center`) do màn cha truyền vào.
 */
export const DonutChart: React.FC<{
  values: number[];
  seriesColors: readonly string[];
  selectedIndex?: number | null;
  onSelect?: (index: number | null) => void;
  size?: number;
  thickness?: number;
  center?: React.ReactNode;
}> = memo(
  ({
    values,
    seriesColors,
    selectedIndex,
    onSelect,
    size = 148,
    thickness = 18,
    center,
  }) => {
    const r = (size - thickness - 6) / 2;
    const c = size / 2;
    // Khe 2px giữa các cung (đổi sang radian theo bán kính)
    const arcs = useMemo(() => donutArcs(values, 2 / r), [values, r]);

    const onTouch = (e: GestureResponderEvent) => {
      const { locationX, locationY } = e.nativeEvent;
      const dx = locationX - c;
      const dy = locationY - c;
      const dist = Math.hypot(dx, dy);
      if (dist < r - thickness || dist > r + thickness) {
        onSelect?.(null);
        return;
      }
      let a = Math.atan2(dy, dx);
      if (a < -Math.PI / 2) {
        a += Math.PI * 2;
      }
      const i = arcs.findIndex(
        arc => a >= arc.startAngle - 0.02 && a <= arc.endAngle + 0.02,
      );
      onSelect?.(i >= 0 && i !== selectedIndex ? i : null);
    };

    return (
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Circle
            cx={c}
            cy={c}
            r={r}
            stroke={colors.divider}
            strokeWidth={thickness}
            fill="none"
          />
          {arcs.map((arc, i) => (
            <Path
              key={i}
              d={arcPath(c, c, r, arc.startAngle, arc.endAngle)}
              stroke={seriesColors[i]}
              strokeWidth={i === selectedIndex ? thickness + 6 : thickness}
              opacity={selectedIndex == null || i === selectedIndex ? 1 : 0.35}
              fill="none"
            />
          ))}
        </Svg>
        <View style={styles.donutCenter} pointerEvents="none">
          {center}
        </View>
        {onSelect ? (
          <View
            style={styles.touch}
            onStartShouldSetResponder={() => true}
            onResponderTerminationRequest={() => true}
            onResponderRelease={onTouch}
          />
        ) : null}
      </View>
    );
  },
);

// ---------------------------------------------------------------------------

/** Thanh tỷ trọng ngang nhiều đoạn, khe 2px giữa các đoạn */
export const StackedBar: React.FC<{
  segments: { value: number; color: string }[];
  height?: number;
  track?: string;
}> = memo(({ segments, height = 10, track = colors.divider }) => {
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  return (
    <View
      style={[
        styles.stack,
        { height, borderRadius: height / 2, backgroundColor: track },
      ]}
    >
      {total > 0
        ? segments
            .filter(s => s.value > 0)
            .map((s, i) => (
              <View
                key={i}
                style={[
                  { flex: s.value / total, backgroundColor: s.color },
                  i > 0 && styles.segGap,
                ]}
              />
            ))
        : null}
    </View>
  );
});

/** Chấm màu + nhãn (chú thích) */
export const LegendDot: React.FC<{ color: string; label: string }> = ({
  color,
  label,
}) => (
  <View style={styles.legend}>
    <View style={[styles.dot, { backgroundColor: color }]} />
    <Text style={styles.legendText} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  touch: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  row: { flexDirection: 'row' },
  donutCenter: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  stack: { flexDirection: 'row', overflow: 'hidden' },
  segGap: { marginLeft: 2 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, color: colors.textSecondary, flexShrink: 1 },
});
