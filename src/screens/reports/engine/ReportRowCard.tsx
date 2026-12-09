import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import { formatDate } from '@/utils/format';
import type { Metric, Row, RowKind, RowLayout } from './types';
import { isZeroValue, metricValue, useValueFormat } from './useValueFormat';

interface Props {
  row: Row;
  kind: RowKind;
  layout: RowLayout;
  /** Thẻ tổng ghim đầu danh sách */
  hero?: boolean;
  /** Có thao tác khi chạm (mở chứng từ / báo cáo chi tiết) */
  onPress?: (row: Row) => void;
}

const firstNonZero = (r: Row, list?: Metric[]) =>
  list?.find(m => !isZeroValue(metricValue(r, m)));

/**
 * 1 dòng báo cáo dạng thẻ. Bố cục theo `RowLayout`:
 *   [ngày · số CT]                        [nhãn số chính]
 *   Tiêu đề (diễn giải / mã - tên)          SỐ CHÍNH (mọi số khác 0)
 *   phụ đề                                  Dư: số dư
 *   [lưới cặp số: Đầu kỳ | Phát sinh | Cuối kỳ]
 *   nhãn: số phụ · nhãn: số phụ
 */
export const ReportRowCard: React.FC<Props> = memo(
  ({ row, kind, layout, hero, onPress }) => {
    const { t } = useTranslation();
    const { format, label } = useValueFormat();

    const date = layout.date ? formatDate(row[layout.date]) : '';
    const voucherNo = layout.voucherNo?.(row) ?? '';
    const title =
      layout.title(row) || (kind === 'total' ? t('reports.total') : ' ');
    const subtitle = layout.subtitle?.(row);
    // Mọi số chính khác 0 (dòng cộng phát sinh có cả Nợ và Có / Thu và Chi)
    const primaries = (layout.primary ?? []).filter(
      m => !isZeroValue(metricValue(row, m)),
    );
    const rawBalance = firstNonZero(row, layout.balance);
    // Dòng đầu kỳ / phát sinh / cuối kỳ: số dư là số chính -> hiện cỡ lớn
    const bigBalance = kind === 'summary' && !hero;
    const amounts =
      bigBalance && rawBalance ? [...primaries, rawBalance] : primaries;
    const balance = bigBalance ? undefined : rawBalance;
    const metrics = (layout.metrics ?? []).filter(
      m => !isZeroValue(metricValue(row, m)),
    );
    const level = Math.min(layout.level?.(row) ?? 0, 4);
    const strong = kind !== 'detail' || hero;

    const body = (
      <>
        {date || voucherNo ? (
          <View style={styles.meta}>
            {date ? <Text style={styles.metaText}>{date}</Text> : null}
            {voucherNo ? (
              <Text
                style={[styles.metaText, onPress && styles.link]}
                numberOfLines={1}
              >
                {date ? ' · ' : ''}
                {voucherNo}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.main}>
          <View style={styles.flex}>
            <Text
              style={[
                styles.title,
                strong && styles.titleStrong,
                hero && styles.heroText,
              ]}
              numberOfLines={kind === 'detail' ? 2 : 1}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text
                style={[styles.subtitle, hero && styles.heroMuted]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>

          {amounts.length || balance ? (
            <View style={styles.amounts}>
              {amounts.map(primary => (
                <React.Fragment key={primary.key}>
                  <Text style={[styles.amountLabel, hero && styles.heroMuted]}>
                    {label(primary)}
                  </Text>
                  <Text
                    style={[
                      styles.amount,
                      strong && styles.amountStrong,
                      hero && styles.heroText,
                    ]}
                  >
                    {format(metricValue(row, primary), primary.format)}
                  </Text>
                </React.Fragment>
              ))}
              {balance ? (
                <Text
                  style={[styles.balance, hero && styles.heroMuted]}
                  numberOfLines={1}
                >
                  {label(balance)}:{' '}
                  {format(metricValue(row, balance), balance.format)}
                </Text>
              ) : null}
            </View>
          ) : null}

          {onPress && !hero ? (
            <ChevronRight size={16} color={colors.textMuted} />
          ) : null}
        </View>

        {layout.pairs?.length ? (
          <View style={[styles.pairs, hero && styles.pairsHero]}>
            {layout.pairLegend ? (
              <View style={styles.legend}>
                <Text style={[styles.pairLabel, hero && styles.heroMuted]}>
                  {' '}
                </Text>
                <Text style={[styles.legendText, hero && styles.heroMuted]}>
                  {t(layout.pairLegend[0])}
                </Text>
                <Text style={[styles.legendText, hero && styles.heroMuted]}>
                  {t(layout.pairLegend[1])}
                </Text>
              </View>
            ) : null}
            {layout.pairs.map(p => {
              const a = metricValue(row, p.a);
              const b = metricValue(row, p.b);
              return (
                <View key={p.label} style={styles.pair}>
                  <Text
                    style={[styles.pairLabel, hero && styles.heroMuted]}
                    numberOfLines={1}
                  >
                    {t(p.label)}
                  </Text>
                  <Text
                    style={[styles.pairValue, hero && styles.heroText]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {isZeroValue(a) ? '–' : format(a, p.a.format)}
                  </Text>
                  <Text
                    style={[styles.pairValueB, hero && styles.heroMuted]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {isZeroValue(b) ? '–' : format(b, p.b.format)}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        {metrics.length ? (
          <Text
            style={[styles.metrics, hero && styles.heroMuted]}
            numberOfLines={2}
          >
            {metrics
              .map(m => `${label(m)}: ${format(metricValue(row, m), m.format)}`)
              .join('  ·  ')}
          </Text>
        ) : null}
      </>
    );

    const style = [
      styles.card,
      kind === 'group' && styles.group,
      kind === 'summary' && styles.summary,
      kind === 'total' && styles.total,
      hero && styles.hero,
      level > 0 && { marginLeft: level * spacing.md },
    ];

    return onPress ? (
      <Pressable
        onPress={() => onPress(row)}
        style={({ pressed }) => [...style, pressed && styles.pressed]}
      >
        {body}
      </Pressable>
    ) : (
      <View style={style}>{body}</View>
    );
  },
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 4,
  },
  pressed: { backgroundColor: colors.divider },
  group: { backgroundColor: colors.background, borderColor: colors.border },
  summary: {
    backgroundColor: colors.infoLight,
    borderColor: colors.infoLight,
  },
  total: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  hero: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
    paddingVertical: spacing.md,
  },
  heroText: { color: colors.textOnPrimary },
  heroMuted: { color: 'rgba(255,255,255,0.78)' },
  meta: { flexDirection: 'row', alignItems: 'center' },
  metaText: { fontSize: 12, color: colors.textMuted },
  link: { color: colors.info, fontWeight: '600', flexShrink: 1 },
  main: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 14, color: colors.text, lineHeight: 19 },
  titleStrong: { fontWeight: '700' },
  subtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  amounts: { alignItems: 'flex-end', maxWidth: '50%' },
  amountLabel: { fontSize: 11, color: colors.textMuted },
  amount: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  amountStrong: { fontWeight: '700' },
  balance: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  pairs: {
    flexDirection: 'row',
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  pairsHero: { borderTopColor: 'rgba(255,255,255,0.3)' },
  pair: { flex: 1, alignItems: 'flex-end' },
  legend: { justifyContent: 'flex-start' },
  legendText: { fontSize: 11, lineHeight: 18, color: colors.textMuted },
  pairLabel: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
    alignSelf: 'stretch',
    textAlign: 'right',
  },
  pairValue: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  pairValueB: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  metrics: { fontSize: 12, color: colors.textSecondary },
});
