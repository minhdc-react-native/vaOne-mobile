import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Calendar, Check, ChevronDown } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import { useSelectedOrgStartDate } from '@/services/orgUnitService';
import { usePeriodStore, useSelectedYear } from '@/store/periodStore';
import { yearOptions } from '@/utils/timeRange';
import { BottomSheet } from './BottomSheet';

/**
 * Năm làm việc dùng chung cho toàn app (đặt ở sidebar).
 * Danh sách từ năm khai báo của ĐVCS (startDate) đến năm hiện tại.
 */
export const YearSelect: React.FC = () => {
  const { t } = useTranslation();
  const year = useSelectedYear();
  const setYear = usePeriodStore(s => s.setYear);
  const [open, setOpen] = useState(false);
  const startDate = useSelectedOrgStartDate();
  const years = useMemo(() => yearOptions(startDate), [startDate]);

  const select = (value: number) => {
    setOpen(false);
    if (value !== year) {
      setYear(value);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={t('timeRange.year')}
      >
        <Calendar size={16} color={colors.primaryDark} />
        <Text style={styles.label}>{t('timeRange.year')}</Text>
        <Text style={styles.value}>{year}</Text>
        <ChevronDown size={16} color={colors.textSecondary} />
      </Pressable>

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('timeRange.selectYear')}
        maxHeight="60%"
      >
        <ScrollView contentContainerStyle={styles.sheetContent}>
          {years.map(value => {
            const active = value === year;
            return (
              <Pressable
                key={value}
                onPress={() => select(value)}
                style={({ pressed }) => [
                  styles.option,
                  active && styles.optionActive,
                  pressed && !active && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[styles.optionText, active && styles.optionTextActive]}
                >
                  {value}
                </Text>
                {active ? <Check size={18} color={colors.primaryDark} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: spacing.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  label: { fontSize: 14, color: colors.textSecondary },
  value: { fontSize: 14, fontWeight: '600', color: colors.text },
  sheetContent: {
    paddingHorizontal: spacing.lg - 4,
    paddingBottom: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginVertical: 2
  },
  optionActive: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryLight,
  },
  optionText: { fontSize: 15, color: colors.text },
  optionTextActive: { color: colors.primaryDark, fontWeight: '600' },
});
