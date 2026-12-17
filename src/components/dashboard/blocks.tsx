import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { cardShadow } from '@/components/common/blocks';
import { colors, radius, spacing } from '@/theme';
import {
  FlaskConical,
  IconType,
  TrendingDown,
  TrendingUp,
} from '@/theme/icons';

/** Khối giao diện dùng chung cho dashboard các phân hệ */

/** Thẻ dashboard: tiêu đề (+ icon, phụ đề, phần phải) và nội dung có lề */
export const DashboardCard: React.FC<{
  title: string;
  subtitle?: string;
  icon?: IconType;
  right?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}> = ({ title, subtitle, icon: Icon, right, children, style }) => (
  <View style={[styles.card, style]}>
    <View style={styles.cardHeader}>
      {Icon ? (
        <View style={styles.cardIcon}>
          <Icon size={16} color={colors.primaryDark} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.cardSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
    {children}
  </View>
);

/**
 * % thay đổi so với kỳ trước. `upIsGood` = tăng là tốt (thu, số dư);
 * với chi phí truyền false để tăng hiện màu xấu. Luôn kèm mũi tên, không chỉ dựa vào màu.
 */
export const DeltaBadge: React.FC<{
  value: number | null;
  upIsGood?: boolean;
  /** Chữ sau viên % (VD "so với đầu tháng") */
  suffix?: string;
}> = ({ value, upIsGood = true, suffix }) => {
  if (value == null || !Number.isFinite(value)) {
    return null;
  }
  const up = value >= 0;
  const good = up === upIsGood;
  const color = good ? colors.success : colors.danger;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <View style={styles.deltaRow}>
      <View style={[styles.delta, good ? styles.deltaGood : styles.deltaBad]}>
        <Icon size={12} color={color} />
        <Text style={[styles.deltaText, good ? styles.good : styles.bad]}>
          {`${up ? '+' : '−'}${Math.abs(value).toFixed(1)}%`}
        </Text>
      </View>
      {suffix ? <Text style={styles.deltaSuffix}>{suffix}</Text> : null}
    </View>
  );
};

/** Ô chỉ số nhỏ (2 ô / hàng): icon + nhãn, số lớn, dòng so sánh */
export const StatTile: React.FC<{
  label: string;
  value: string;
  icon: IconType;
  color: string;
  tint: string;
  footer?: React.ReactNode;
}> = ({ label, value, icon: Icon, color, tint, footer }) => (
  <View style={styles.tile}>
    <View style={styles.tileHead}>
      <View style={[styles.tileIcon, { backgroundColor: tint }]}>
        <Icon size={16} color={color} />
      </View>
      <Text style={styles.tileLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
    <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    {footer}
  </View>
);

/** Nhãn "Dữ liệu mẫu" khi dashboard chưa nối API */
export const SampleBadge: React.FC<{ label: string }> = ({ label }) => (
  <View style={styles.sample}>
    <FlaskConical size={12} color={colors.warning} />
    <Text style={styles.sampleText}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.md,
    ...cardShadow,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  cardIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  cardSubtitle: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  delta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  deltaText: { fontSize: 11, fontWeight: '700' },
  deltaGood: { backgroundColor: colors.successLight },
  deltaBad: { backgroundColor: colors.dangerLight },
  good: { color: colors.success },
  bad: { color: colors.danger },
  deltaSuffix: { fontSize: 12, color: colors.textMuted },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    ...cardShadow,
  },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tileIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  tileValue: { fontSize: 18, fontWeight: '700', color: colors.text },
  sample: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  sampleText: { fontSize: 11, fontWeight: '600', color: colors.warning },
});
