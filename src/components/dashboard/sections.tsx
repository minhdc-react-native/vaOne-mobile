import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { appAlert, errorText } from '@/components/common/appAlert';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { colors, radius, spacing } from '@/theme';
import {
  CalendarClock,
  CircleAlert,
  Clock,
  IconType,
  Info,
  RefreshCw,
  TriangleAlert,
} from '@/theme/icons';
import { DashboardCard, DeltaBadge, SampleBadge, StatTile } from './blocks';
import {
  DonutChart,
  GroupedColumnChart,
  LegendDot,
  StackedBar,
} from './charts';
import {
  DashboardSnapshot,
  formatSnapshotTime,
  isSnapshotStale,
} from './dashboardSnapshot';
import {
  AGING_KEYS,
  AgingBuckets,
  DashboardAlert,
  DueItem,
  OTHER_COLOR,
  SERIES_COLORS,
  compactNumber,
  daysUntil,
  defaultMonthIndex,
  foldSmallest,
} from './dashboardUtils';

/**
 * Khối thống kê dùng chung cho dashboard mọi phân hệ (mobile).
 * Mỗi dashboard chỉ ghép các khối này với dữ liệu của mình.
 * Giống web: vaOnline2026 `src/shared/components/charts/dashboardSections.tsx`.
 */

// ---------------------------------------------------------------- định dạng

/** compact (1,25 tỷ), axis (trục, 1 số lẻ), full (tiền hạch toán đủ số) */
export const useDashboardFormat = () => {
  const { t } = useTranslation();
  const { money, params, baseCurrency } = useNumberFormat();
  const units = useMemo(
    () => ({
      thousand: t('dashboard.units.thousand'),
      million: t('dashboard.units.million'),
      billion: t('dashboard.units.billion'),
    }),
    [t],
  );
  const compact = useCallback(
    (v: number) => compactNumber(v, units, params.decimalSeparator),
    [params.decimalSeparator, units],
  );
  const axis = useCallback(
    (v: number) => compactNumber(v, units, params.decimalSeparator, 1),
    [params.decimalSeparator, units],
  );
  const full = useCallback(
    (v: number) => money(v, baseCurrency, { keepZero: true }),
    [baseCurrency, money],
  );
  return { compact, axis, full, money, baseCurrency };
};

/** % có 1 số lẻ theo dấu thập phân tham số */
export const usePercent = () => {
  const { params } = useNumberFormat();
  return useCallback(
    (v: number, digits = 1) =>
      `${v.toFixed(digits).replace('.', params.decimalSeparator)}%`,
    [params.decimalSeparator],
  );
};

/** Tuổi nợ -> các dòng của `BucketCard` (nhãn `dashboard.aging.*`) */
export const useAgingItems = (aging: AgingBuckets): BucketItem[] => {
  const { t } = useTranslation();
  return useMemo(
    () =>
      AGING_KEYS.map(k => ({
        key: k,
        label: t(`dashboard.aging.${k}`),
        value: aging[k],
      })),
    [aging, t],
  );
};

/** Khoản sắp đến hạn -> dòng của `RankedListCard` (≤ 7 ngày: tô cam) */
export const useDueItems = (items: DueItem[]): RankedItem[] => {
  const { t } = useTranslation();
  const { compact } = useDashboardFormat();
  return useMemo(() => {
    const today = new Date();
    return items.map(x => {
      const days = daysUntil(x.dueDate, today);
      const [y, m, d] = x.dueDate.split('-');
      return {
        key: x.voucherNo,
        title: x.partnerName,
        sub: `${x.voucherNo} · ${d}/${m}/${y}`,
        value: compact(x.amount),
        valueSub:
          days <= 0
            ? t('dashboard.dueToday')
            : t('dashboard.dueIn', { count: days }),
        valueSubTone: days <= 7 ? ('warning' as const) : ('muted' as const),
        icon: CalendarClock,
      };
    });
  }, [compact, items, t]);
};

// ---------------------------------------------------------------- khung

export interface DashboardQuery<T> {
  snapshot?: DashboardSnapshot<T>;
  isLoading: boolean;
  error: unknown;
  retry: () => unknown;
  isRefreshing: boolean;
  refresh: () => Promise<unknown>;
  isSample?: boolean;
}

/**
 * Khung 1 dashboard: dòng "Cập nhật lúc …" + nhãn mẫu + nút Làm mới,
 * trạng thái tải / lỗi, rồi phần thân `children(data, year)`.
 */
export function DashboardScaffold<T>({
  query,
  children,
}: {
  query: DashboardQuery<T>;
  children: (data: T, year: number) => React.ReactNode;
}) {
  const { t } = useTranslation();
  const { snapshot, isLoading, error, retry, isRefreshing, refresh } = query;

  const onRefresh = useCallback(() => {
    refresh().catch(e =>
      appAlert.error(
        t('dashboard.refreshFailed'),
        errorText(e, t('common.loadError')),
      ),
    );
  }, [refresh, t]);

  let body: React.ReactNode = null;
  if (snapshot) {
    body = children(snapshot.data, snapshot.year);
  } else if (isLoading) {
    body = (
      <View style={styles.placeholder}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  } else if (error) {
    body = (
      <Pressable style={styles.placeholder} onPress={() => retry()}>
        <Text style={styles.placeholderText}>
          {errorText(error, t('common.loadError'))}
        </Text>
        <Text style={styles.retry}>{t('common.retry')}</Text>
      </Pressable>
    );
  }

  const stale = snapshot ? isSnapshotStale(snapshot.generatedAt) : false;
  return (
    <View>
      <View style={styles.topRow}>
        <View style={styles.flex}>
          {snapshot ? (
            <View style={styles.timeRow}>
              <Clock
                size={12}
                color={stale ? colors.warning : colors.textSecondary}
              />
              <Text
                style={[styles.time, stale && styles.staleText]}
                numberOfLines={1}
              >
                {t('dashboard.updatedAt', {
                  time: formatSnapshotTime(snapshot.generatedAt),
                })}
                {stale ? ` · ${t('dashboard.stale')}` : ''}
              </Text>
            </View>
          ) : null}
          {query.isSample ? (
            <SampleBadge label={t('dashboard.sample')} />
          ) : null}
        </View>
        <Pressable
          onPress={onRefresh}
          disabled={isRefreshing || !snapshot}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('dashboard.refresh')}
          accessibilityState={{ busy: isRefreshing }}
          style={({ pressed }) => [
            styles.refreshBtn,
            pressed && styles.pressed,
            !snapshot && styles.disabled,
          ]}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color={colors.primaryDark} />
          ) : (
            <RefreshCw size={14} color={colors.primaryDark} />
          )}
          <Text style={styles.refreshText}>
            {isRefreshing ? t('dashboard.refreshing') : t('dashboard.refresh')}
          </Text>
        </Pressable>
      </View>
      {body}
    </View>
  );
}

// ---------------------------------------------------------------- thẻ tổng

export interface HeroSegment {
  key: string;
  label: string;
  value: number;
  color: string;
  icon?: IconType;
}

/**
 * Thẻ số tổng: số lớn, % so với kỳ trước, thanh tỷ trọng và 2–4 phần tách
 * (VD tiền gửi / tiền mặt, trong hạn / quá hạn, còn lại / hao mòn).
 */
export const HeroCard: React.FC<{
  title: string;
  icon: IconType;
  value: number;
  delta?: { value: number | null; suffix?: string; upIsGood?: boolean };
  segments: HeroSegment[];
  /** Ghi chú dưới số lớn (VD "Nguyên giá 12,4 tỷ") */
  note?: string;
  style?: StyleProp<ViewStyle>;
}> = ({ title, icon, value, delta, segments, note, style }) => {
  const { compact, full } = useDashboardFormat();
  const pct = usePercent();
  const total = segments.reduce((s, x) => s + Math.max(x.value, 0), 0);
  return (
    <DashboardCard title={title} icon={icon} style={[styles.firstCard, style]}>
      <Text style={styles.bigValue} numberOfLines={1} adjustsFontSizeToFit>
        {full(value)}
      </Text>
      {note ? <Text style={styles.heroNote}>{note}</Text> : null}
      <View style={styles.deltaRow}>
        {delta ? (
          <DeltaBadge
            value={delta.value}
            suffix={delta.suffix}
            upIsGood={delta.upIsGood}
          />
        ) : null}
      </View>
      <StackedBar
        segments={segments.map(s => ({
          value: Math.max(s.value, 0),
          color: s.color,
        }))}
      />
      <View style={styles.splitRow}>
        {segments.map(s => (
          <View
            key={s.key}
            style={segments.length > 2 ? styles.splitHalf : styles.split}
          >
            <View style={styles.splitHead}>
              <View style={[styles.dot, { backgroundColor: s.color }]} />
              {s.icon ? (
                <s.icon size={14} color={colors.textSecondary} />
              ) : null}
              <Text style={styles.splitLabel} numberOfLines={1}>
                {s.label}
              </Text>
            </View>
            <Text style={styles.splitValue}>{compact(s.value)}</Text>
            <Text style={styles.muted}>
              {pct(total ? (Math.max(s.value, 0) / total) * 100 : 0)}
            </Text>
          </View>
        ))}
      </View>
    </DashboardCard>
  );
};

// ---------------------------------------------------------------- ô chỉ số

export interface KpiTileProps {
  label: string;
  value: string;
  icon: IconType;
  color: string;
  tint: string;
  /** % so với kỳ trước (null = không so) */
  delta?: number | null;
  upIsGood?: boolean;
  note?: string;
  onPress?: () => void;
}

/** Ô chỉ số: số + % so với kỳ trước + ghi chú (VD "86 chứng từ") */
export const KpiTile: React.FC<KpiTileProps> = ({
  delta,
  upIsGood,
  note,
  onPress,
  ...tile
}) => {
  const content = (
    <StatTile
      {...tile}
      footer={
        delta !== undefined || note ? (
          <>
            {delta !== undefined ? (
              <DeltaBadge value={delta} upIsGood={upIsGood} />
            ) : null}
            {note ? (
              <Text style={styles.tileNote} numberOfLines={1}>
                {note}
              </Text>
            ) : null}
          </>
        ) : undefined
      }
    />
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.flex, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  ) : (
    content
  );
};

/** Hàng 2 ô chỉ số */
export const TileRow: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => <View style={styles.tiles}>{children}</View>;

// ---------------------------------------------------------------- 12 tháng

export interface FlowSeries {
  label: string;
  color: string;
}

/**
 * Cột nhóm 12 tháng của năm (cuộn ngang, chạm chọn tháng) + hộp chi tiết
 * tháng đang chọn. `net` = dòng chênh lệch (VD thu − chi), không có thì ẩn.
 */
export const MonthlyFlowCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: IconType;
  year: number;
  /** 12 phần tử, values theo thứ tự `series` */
  months: { month: number; values: number[] }[];
  series: FlowSeries[];
  /** `neutral`: chỉ là tổng, không tô xanh/đỏ, không dấu +/− */
  net?: {
    label: string;
    value: (values: number[]) => number;
    neutral?: boolean;
  };
}> = ({ title, subtitle, icon, year, months, series, net }) => {
  const { t } = useTranslation();
  const { axis, full } = useDashboardFormat();
  const defaultIndex = useMemo(
    () =>
      defaultMonthIndex(
        year,
        months.map(m => m.values),
      ),
    [months, year],
  );
  const [pick, setPick] = useState<{ year: number; index: number }>();
  const index = pick?.year === year ? pick.index : defaultIndex;
  const onSelect = useCallback(
    (i: number) => setPick({ year, index: i }),
    [year],
  );
  const columns = useMemo(
    () =>
      months.map(m => ({
        label: t('dashboard.monthShort', { month: m.month }),
        values: m.values,
      })),
    [months, t],
  );
  const sel = months[index];
  const netValue = sel && net ? net.value(sel.values) : 0;
  const colorsBySeries = useMemo(() => series.map(s => s.color), [series]);

  return (
    <DashboardCard title={title} subtitle={subtitle} icon={icon}>
      {sel ? (
        <View style={styles.selBox}>
          <Text style={styles.selTitle}>
            {t('dashboard.monthLabel', { month: sel.month, year })}
          </Text>
          {series.map((s, i) => (
            <View key={s.label} style={styles.valueLine}>
              <LegendDot color={s.color} label={s.label} />
              <Text style={styles.valueLineValue}>{full(sel.values[i])}</Text>
            </View>
          ))}
          {net ? (
            <View style={styles.netRow}>
              <Text style={styles.netLabel}>{net.label}</Text>
              {net.neutral ? (
                <Text style={styles.netValue}>{full(netValue)}</Text>
              ) : (
                <Text
                  style={[
                    styles.netValue,
                    netValue >= 0 ? styles.goodText : styles.dangerText,
                  ]}
                >
                  {netValue >= 0 ? '+' : '−'}
                  {full(Math.abs(netValue))}
                </Text>
              )}
            </View>
          ) : null}
        </View>
      ) : null}
      <GroupedColumnChart
        data={columns}
        seriesColors={colorsBySeries}
        formatAxis={axis}
        selectedIndex={index}
        onSelect={onSelect}
      />
      <View style={styles.legendRow}>
        {series.map(s => (
          <LegendDot key={s.label} color={s.color} label={s.label} />
        ))}
      </View>
    </DashboardCard>
  );
};

// ---------------------------------------------------------------- tuổi nợ

export interface BucketItem {
  key: string;
  label: string;
  value: number;
}

/**
 * Phân bổ theo nhóm có thứ tự (tuổi nợ, tuổi tồn kho): 1 thanh xếp chồng
 * + từng dòng nhãn / số tiền / %. Màu theo thứ tự nhóm, không theo độ lớn.
 */
export const BucketCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: IconType;
  items: BucketItem[];
  colors: readonly string[];
  /** Dòng tổng phía trên (VD "Quá hạn 1,2 tỷ · 23%") */
  summary?: string;
}> = ({ title, subtitle, icon, items, colors: palette, summary }) => {
  const { compact } = useDashboardFormat();
  const pct = usePercent();
  const total = items.reduce((s, x) => s + x.value, 0);
  return (
    <DashboardCard title={title} subtitle={subtitle} icon={icon}>
      {summary ? <Text style={styles.summary}>{summary}</Text> : null}
      <StackedBar
        height={12}
        segments={items.map((x, i) => ({ value: x.value, color: palette[i] }))}
      />
      <View style={styles.bucketList}>
        {items.map((x, i) => (
          <View key={x.key} style={styles.mixRow}>
            <View style={[styles.mixDot, { backgroundColor: palette[i] }]} />
            <Text style={styles.mixLabel} numberOfLines={1}>
              {x.label}
            </Text>
            <Text style={styles.mixValue}>{compact(x.value)}</Text>
            <Text style={styles.mixShare}>
              {pct(total ? (x.value / total) * 100 : 0)}
            </Text>
          </View>
        ))}
      </View>
    </DashboardCard>
  );
};

// ---------------------------------------------------------------- xếp hạng

export interface RankedItem {
  key: string;
  title: string;
  sub?: string;
  /** Số chính đã định dạng */
  value: string;
  /** Dòng nhỏ dưới số chính (VD "Quá hạn 120 tr") */
  valueSub?: string;
  valueSubTone?: 'muted' | 'danger' | 'warning';
  /** Độ dài thanh (bỏ trống = không vẽ thanh) */
  amount?: number;
  /** Màu thanh riêng của dòng (mặc định `barColor` của thẻ) */
  barColor?: string;
  icon?: IconType;
}

/** Danh sách xếp hạng: icon, tên, mã, số tiền, thanh so với dòng lớn nhất */
export const RankedListCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: IconType;
  items: RankedItem[];
  barColor?: string;
  /** Hiện số thứ tự thay cho icon dòng */
  numbered?: boolean;
  empty?: string;
}> = ({
  title,
  subtitle,
  icon,
  items,
  barColor = SERIES_COLORS[0],
  numbered,
  empty,
}) => {
  const max = Math.max(...items.map(x => x.amount ?? 0), 1);
  return (
    <DashboardCard title={title} subtitle={subtitle} icon={icon}>
      {!items.length && empty ? (
        <Text style={styles.emptyText}>{empty}</Text>
      ) : null}
      {items.map((x, i) => {
        const Icon = x.icon;
        return (
          <View key={x.key} style={[styles.rank, i > 0 && styles.divider]}>
            <View style={styles.rankIcon}>
              {numbered || !Icon ? (
                <Text style={styles.rankNo}>{i + 1}</Text>
              ) : (
                <Icon size={16} color={colors.textSecondary} />
              )}
            </View>
            <View style={styles.flex}>
              <View style={styles.rankTop}>
                <Text style={styles.rankTitle} numberOfLines={1}>
                  {x.title}
                </Text>
                <Text style={styles.rankValue}>{x.value}</Text>
              </View>
              {x.sub || x.valueSub ? (
                <View style={styles.rankTop}>
                  <Text style={styles.rankSub} numberOfLines={1}>
                    {x.sub ?? ''}
                  </Text>
                  {x.valueSub ? (
                    <Text
                      style={[
                        styles.rankSub,
                        x.valueSubTone === 'danger' && styles.dangerText,
                        x.valueSubTone === 'warning' && styles.warningText,
                      ]}
                    >
                      {x.valueSub}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              {x.amount != null ? (
                <View style={styles.rankBar}>
                  <StackedBar
                    height={4}
                    segments={[
                      {
                        value: Math.max(x.amount, 0),
                        color: x.barColor ?? barColor,
                      },
                      {
                        value: max - Math.max(x.amount, 0),
                        color: 'transparent',
                      },
                    ]}
                  />
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </DashboardCard>
  );
};

// ---------------------------------------------------------------- cơ cấu

/** Vành khăn cơ cấu: top N + "Khác", chạm lát hoặc dòng để xem chi tiết */
export const MixDonutCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: IconType;
  items: { key: string; label: string; value: number }[];
  /** Chữ giữa vành khi chưa chọn lát */
  totalLabel: string;
  maxSlices?: number;
}> = ({ title, subtitle, icon, items, totalLabel, maxSlices = 5 }) => {
  const { t } = useTranslation();
  const { compact } = useDashboardFormat();
  const pct = usePercent();
  const mix = useMemo(
    () => foldSmallest(items, maxSlices, t('dashboard.other')),
    [items, maxSlices, t],
  );
  const mixColors = mix.map((m, i) =>
    m.key === 'other' ? OTHER_COLOR : SERIES_COLORS[i],
  );
  const total = mix.reduce((s, m) => s + m.value, 0);
  const [index, setIndex] = useState<number | null>(null);
  const sel = index != null ? mix[index] : null;
  return (
    <DashboardCard title={title} subtitle={subtitle} icon={icon}>
      <View style={styles.donutWrap}>
        <DonutChart
          values={mix.map(m => m.value)}
          seriesColors={mixColors}
          selectedIndex={index}
          onSelect={setIndex}
          center={
            <>
              <Text style={styles.donutLabel} numberOfLines={2}>
                {sel ? sel.label : totalLabel}
              </Text>
              <Text style={styles.donutValue}>
                {compact(sel ? sel.value : total)}
              </Text>
              {sel ? (
                <Text style={styles.donutLabel}>
                  {pct(total ? (sel.value / total) * 100 : 0)}
                </Text>
              ) : null}
            </>
          }
        />
      </View>
      {mix.map((m, i) => (
        <Pressable
          key={m.key}
          onPress={() => setIndex(index === i ? null : i)}
          style={[styles.mixRow, index === i && styles.mixRowActive]}
        >
          <View style={[styles.mixDot, { backgroundColor: mixColors[i] }]} />
          <Text style={styles.mixLabel} numberOfLines={1}>
            {m.label}
          </Text>
          <Text style={styles.mixValue}>{compact(m.value)}</Text>
          <Text style={styles.mixShare}>
            {pct(total ? (m.value / total) * 100 : 0)}
          </Text>
        </Pressable>
      ))}
    </DashboardCard>
  );
};

// ---------------------------------------------------------------- bảng số

export interface MetricRow {
  key: string;
  label: string;
  value: string;
  /** Dòng tổng / kết quả: chữ đậm, có gạch trên */
  total?: boolean;
  tone?: 'good' | 'bad';
  /** Thanh tiến độ 0–100 dưới dòng */
  progress?: number;
  progressColor?: string;
}

/** Bảng nhãn – số (kết quả kinh doanh, tình trạng, tiến độ đơn hàng…) */
export const MetricListCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: IconType;
  rows: MetricRow[];
}> = ({ title, subtitle, icon, rows }) => (
  <DashboardCard title={title} subtitle={subtitle} icon={icon}>
    {rows.map(r => (
      <View key={r.key} style={[styles.metric, r.total && styles.metricTotal]}>
        <View style={styles.rankTop}>
          <Text
            style={[styles.metricLabel, r.total && styles.metricLabelTotal]}
            numberOfLines={1}
          >
            {r.label}
          </Text>
          <Text
            style={[
              styles.metricValue,
              r.total && styles.metricValueTotal,
              r.tone === 'good' && styles.goodText,
              r.tone === 'bad' && styles.dangerText,
            ]}
          >
            {r.value}
          </Text>
        </View>
        {r.progress != null ? (
          <View style={styles.rankBar}>
            <StackedBar
              height={6}
              segments={[
                {
                  value: Math.min(Math.max(r.progress, 0), 100),
                  color: r.progressColor ?? SERIES_COLORS[0],
                },
                {
                  value: 100 - Math.min(Math.max(r.progress, 0), 100),
                  color: 'transparent',
                },
              ]}
            />
          </View>
        ) : null}
      </View>
    ))}
  </DashboardCard>
);

// ---------------------------------------------------------------- cảnh báo

const ALERT_STYLE: Record<
  DashboardAlert['level'],
  { icon: IconType; color: string; tint: string }
> = {
  danger: { icon: CircleAlert, color: colors.danger, tint: colors.dangerLight },
  warning: {
    icon: TriangleAlert,
    color: colors.warning,
    tint: colors.warningLight,
  },
  info: { icon: Info, color: colors.info, tint: colors.infoLight },
};

/**
 * Cảnh báo cần chú ý. `prefix` = nhóm key i18n chứa `alerts.<key>`
 * (VD `dashboard.purchase`). `source` (Trang chủ) = tên phân hệ đứng trước.
 */
export const AlertsCard: React.FC<{
  title?: string;
  alerts: (DashboardAlert & { prefix: string; source?: string })[];
}> = ({ title, alerts }) => {
  const { t } = useTranslation();
  if (!alerts.length) {
    return null;
  }
  return (
    <DashboardCard
      title={title ?? t('dashboard.alertsTitle')}
      icon={TriangleAlert}
    >
      {alerts.map((a, i) => {
        const s = ALERT_STYLE[a.level];
        return (
          <View
            key={`${a.prefix}.${a.key}`}
            style={[
              styles.alert,
              { backgroundColor: s.tint },
              i > 0 && styles.alertGap,
            ]}
          >
            <s.icon size={18} color={s.color} />
            <View style={styles.flex}>
              {a.source ? (
                <Text style={[styles.alertSource, { color: s.color }]}>
                  {a.source}
                </Text>
              ) : null}
              <Text style={styles.alertText}>
                {t(`${a.prefix}.alerts.${a.key}`, a.params)}
              </Text>
            </View>
          </View>
        );
      })}
    </DashboardCard>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
  muted: { fontSize: 12, color: colors.textMuted },
  // khung
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  time: { fontSize: 12, color: colors.textSecondary, flexShrink: 1 },
  staleText: { color: colors.warning, fontWeight: '600' },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    marginLeft: spacing.sm,
  },
  refreshText: { fontSize: 12, fontWeight: '600', color: colors.primaryDark },
  placeholder: {
    marginTop: spacing.md,
    paddingVertical: spacing.xl * 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  placeholderText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retry: { fontSize: 13, fontWeight: '600', color: colors.primaryDark },
  // thẻ tổng
  firstCard: { marginTop: spacing.sm },
  bigValue: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  heroNote: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  deltaRow: { marginTop: spacing.xs, marginBottom: spacing.lg },
  splitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
    columnGap: spacing.md,
    marginTop: spacing.md,
  },
  split: { flex: 1 },
  splitHalf: { width: '47%' },
  splitHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  splitLabel: { fontSize: 12, color: colors.textSecondary, flexShrink: 1 },
  splitValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  // ô
  tiles: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  tileNote: { fontSize: 11, color: colors.textMuted },
  // 12 tháng
  selBox: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  selTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  valueLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valueLineValue: { fontSize: 13, fontWeight: '600', color: colors.text },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 6,
    marginTop: 2,
  },
  netLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  netValue: { fontSize: 13, fontWeight: '700', color: colors.text },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  // nhóm / cơ cấu
  summary: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  bucketList: { marginTop: spacing.sm },
  donutWrap: { alignItems: 'center', marginBottom: spacing.md },
  donutLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  donutValue: { fontSize: 17, fontWeight: '800', color: colors.text },
  mixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  mixRowActive: { backgroundColor: colors.background },
  mixDot: { width: 10, height: 10, borderRadius: 5 },
  mixLabel: { flex: 1, fontSize: 13, color: colors.text },
  mixValue: { fontSize: 13, fontWeight: '600', color: colors.text },
  mixShare: {
    width: 52,
    textAlign: 'right',
    fontSize: 12,
    color: colors.textMuted,
  },
  // xếp hạng
  emptyText: { fontSize: 13, color: colors.textMuted },
  rank: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rankIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNo: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  rankTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rankTitle: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  rankValue: { fontSize: 14, fontWeight: '700', color: colors.text },
  rankSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  rankBar: { marginTop: spacing.sm },
  dangerText: { color: colors.danger },
  warningText: { color: colors.warning },
  goodText: { color: colors.success },
  // bảng số
  metric: { paddingVertical: 8 },
  metricTotal: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginTop: 2,
  },
  metricLabel: { flex: 1, fontSize: 13, color: colors.textSecondary },
  metricLabelTotal: { color: colors.text, fontWeight: '700' },
  metricValue: { fontSize: 13, fontWeight: '600', color: colors.text },
  metricValueTotal: { fontSize: 14, fontWeight: '800' },
  // cảnh báo
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  alertGap: { marginTop: spacing.sm },
  alertSource: { fontSize: 11, fontWeight: '700', marginBottom: 2 },
  alertText: { fontSize: 13, color: colors.text, lineHeight: 18 },
});
