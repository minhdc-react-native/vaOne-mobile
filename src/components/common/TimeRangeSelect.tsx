import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Calendar, Check, ChevronDown } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import { formatDate } from '@/utils/format';
import { useSelectedYear } from '@/store/periodStore';
import {
  currentMonthKey,
  currentQuarterKey,
  getTimeRange,
  TIME_RANGE_GROUPS,
  TimeRangeKey,
} from '@/utils/timeRange';
import { BottomSheet } from './BottomSheet';

interface Props {
  value: TimeRangeKey;
  onChange: (key: TimeRangeKey) => void;
  /** Có lựa chọn "Tất cả" (danh sách chứng từ). Báo cáo bắt buộc có ngày -> false */
  allowAll?: boolean;
  /** Chỉ tháng / quý / năm — bỏ nhóm Ngày & tuần (web: TimeRange forMonth / MONTH_OPTIONS) */
  forMonth?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Combo chọn kỳ thời gian (web: TimeRange).
 * Ô chọn hiển thị kỳ + khoảng ngày; chạm mở bảng chọn chia nhóm:
 * Ngày & tuần, 12 tháng, 4 quý, Kỳ tổng hợp.
 * Khoảng ngày theo năm làm việc chung (`useSelectedYear`).
 */
export const TimeRangeSelect: React.FC<Props> = ({
  value,
  onChange,
  allowAll,
  forMonth,
  style,
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const year = useSelectedYear();
  const range = getTimeRange(value, new Date(), year);

  // Tính 1 lần khi mở để đánh dấu tháng / quý hiện tại
  const current = useMemo(
    () => new Set<TimeRangeKey>([currentMonthKey(), currentQuarterKey()]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open],
  );

  const select = (key: TimeRangeKey) => {
    setOpen(false);
    if (key !== value) {
      onChange(key);
    }
  };

  const renderOption = (key: TimeRangeKey, columns: number) => {
    const active = key === value;
    return (
      <View key={key} style={{ width: `${100 / columns}%` }}>
        <Pressable
          onPress={() => select(key)}
          style={({ pressed }) => [
            styles.option,
            current.has(key) && styles.optionCurrent,
            active && styles.optionActive,
            pressed && !active && styles.optionPressed,
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
        >
          <Text
            style={[styles.optionText, active && styles.optionTextActive]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {t(`timeRange.options.${key}`)}
          </Text>
        </Pressable>
      </View>
    );
  };

  const timeField = (
    <Pressable
      onPress={() => setOpen(true)}
      style={({ pressed }) => [styles.field, pressed && styles.fieldPressed]}
      accessibilityRole="button"
      accessibilityLabel={t('timeRange.label')}
    >
      <View style={styles.fieldIcon}>
        <Calendar size={18} color={colors.primary} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.fieldLabel}>{t('timeRange.label')}</Text>
        <Text style={styles.fieldValue} numberOfLines={1}>
          {t(`timeRange.options.${value}`)}
          <Text style={styles.fieldRange}>
            {'  '}
            {range
              ? `${formatDate(range.from)} – ${formatDate(range.to)}`
              : t('timeRange.allDesc')}
          </Text>
        </Text>
      </View>
      <ChevronDown size={20} color={colors.textSecondary} />
    </Pressable>
  );

  return (
    <>
      <View style={style}>{timeField}</View>

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('timeRange.select')}
        withYearSelect={true}
        maxHeight="85%"
      >
        <ScrollView contentContainerStyle={styles.sheetContent}>
          {allowAll ? (
            <Pressable
              onPress={() => select('all')}
              style={({ pressed }) => [
                styles.allRow,
                value === 'all' && styles.allRowActive,
                pressed && styles.optionPressed,
              ]}
            >
              <Text
                style={[
                  styles.allText,
                  value === 'all' && styles.allTextActive,
                ]}
              >
                {t('timeRange.options.all')}
              </Text>
              {value === 'all' ? (
                <Check size={18} color={colors.primaryDark} />
              ) : null}
            </Pressable>
          ) : null}

          {TIME_RANGE_GROUPS.filter(g => !forMonth || g.key !== 'day').map(
            group => (
              <View key={group.key} style={styles.group}>
                <Text style={styles.groupTitle}>
                  {t(`timeRange.groups.${group.key}`)}
                </Text>
                <View style={styles.grid}>
                  {group.items.map(k => renderOption(k, group.columns))}
                </View>
              </View>
            ),
          )}
        </ScrollView>
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  fieldPressed: { backgroundColor: colors.divider },
  fieldIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: { fontSize: 12, color: colors.textMuted },
  fieldValue: { fontSize: 15, fontWeight: '600', color: colors.text },
  fieldRange: { fontSize: 13, fontWeight: '400', color: colors.textSecondary },
  sheetContent: {
    paddingHorizontal: spacing.lg - 4,
    paddingBottom: spacing.md,
  },
  allRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  allRowActive: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryLight,
  },
  allText: { fontSize: 15, color: colors.text },
  allTextActive: { color: colors.primaryDark, fontWeight: '600' },
  group: { marginTop: spacing.md },
  groupTitle: {
    marginHorizontal: 4,
    marginBottom: spacing.xs,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  option: {
    margin: 4,
    height: 40,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCurrent: { borderColor: colors.primaryBorder },
  optionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionPressed: { backgroundColor: colors.divider },
  optionText: { fontSize: 14, color: colors.text },
  optionTextActive: { color: colors.textOnPrimary, fontWeight: '600' },
});
