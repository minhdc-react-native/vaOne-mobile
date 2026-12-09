import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQueries } from '@tanstack/react-query';
import {
  AppSwitch,
  BottomSheet,
  SearchSelectSheet,
  SelectItem,
  TimeRangeSelect,
} from '@/components/common';
import { useAuthStore } from '@/store/authStore';
import { Check, ChevronDown, X } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import type { TimeRangeKey } from '@/utils/timeRange';
import type {
  FilterField,
  FilterValue,
  FilterValues,
  SelectOption,
} from './types';
import { items } from './reportUtils';

interface Props {
  fields: FilterField[];
  value: FilterValues;
  onChange: (key: string, v: FilterValue) => void;
  /** Ô bắt buộc đang thiếu -> viền đỏ */
  missingKey?: string;
  /** Mở sẵn bảng chọn của ô này (VD lần đầu vào báo cáo thiếu tài khoản) */
  openKey?: string | null;
  onOpenHandled?: () => void;
}

type OptionField = Extract<FilterField, { kind: 'select' }>;

const YEAR_SPAN = 6;

/**
 * Thanh lọc báo cáo (thay hộp lọc của web):
 * dòng 1 chọn kỳ, dòng 2 là dãy chip — mỗi điều kiện 1 chip,
 * chạm mở bảng chọn, đổi xong tải lại báo cáo ngay.
 */
export const ReportFilterBar: React.FC<Props> = ({
  fields,
  value,
  onChange,
  missingKey,
  openKey,
  onOpenHandled,
}) => {
  const { t } = useTranslation();
  const orgId = useAuthStore(s => s.selectedOrgUnit?.id ?? null);
  const [open, setOpen] = useState<string | null>(null);
  const active = openKey ?? open;
  const close = () => {
    setOpen(null);
    onOpenHandled?.();
  };

  const period = fields.find(f => f.kind === 'period');
  const chips = fields.filter(f => f.kind !== 'period');
  const current = fields.find(f => f.key === active);

  // Lựa chọn lấy từ server (VD bậc tài khoản theo cây tài khoản)
  const sources = useMemo(
    () =>
      fields.flatMap(f =>
        f.kind === 'select' && f.loadOptions ? [f.loadOptions] : [],
      ),
    [fields],
  );
  const loaded = useQueries({
    queries: sources.map(src => ({
      queryKey: ['reportOptions', orgId, src.id],
      queryFn: src.fetch,
      enabled: !!orgId,
      staleTime: 5 * 60 * 1000,
    })),
  });
  const optionsOf = (f: OptionField): SelectOption[] => {
    if (!f.loadOptions) {
      return f.options;
    }
    const i = sources.indexOf(f.loadOptions);
    return [...f.options, ...(loaded[i]?.data ?? [])];
  };
  const loadingOf = (f: OptionField) =>
    !!f.loadOptions && !!loaded[sources.indexOf(f.loadOptions)]?.isLoading;
  const label = (o: SelectOption) => t(o.labelKey, o.labelParams);

  const chipText = (f: FilterField): string => {
    const v = value[f.key];
    switch (f.kind) {
      case 'lookup': {
        const list = items(v);
        if (!list.length) {
          return t(f.labelKey);
        }
        return list.length === 1
          ? list[0].code || list[0].name
          : t('reports.filter.selectedCount', {
              label: t(f.labelKey),
              count: list.length,
            });
      }
      case 'select': {
        const selected = f.multiple
          ? String(v ?? '')
              .split(';')
              .filter(Boolean)
          : [String(v ?? '')];
        const labels = optionsOf(f)
          .filter(o => selected.includes(String(o.value)))
          .map(label);
        return labels.length === 1
          ? labels[0]
          : labels.length
          ? t('reports.filter.selectedCount', {
              label: t(f.labelKey),
              count: labels.length,
            })
          : t(f.labelKey);
      }
      case 'year':
        return `${t(f.labelKey)} ${v ?? ''}`;
      case 'toggle':
        return t(f.labelKey);
      default:
        return '';
    }
  };

  const isSet = (f: FilterField) => {
    const v = value[f.key];
    if (f.kind === 'lookup') {
      return items(v).length > 0;
    }
    if (f.kind === 'toggle') {
      return v === true;
    }
    return v != null && v !== '';
  };

  const renderOptions = (f: OptionField) => {
    const options = optionsOf(f);
    const selected = new Set(
      f.multiple
        ? String(value[f.key] ?? '')
            .split(';')
            .filter(Boolean)
        : [String(value[f.key] ?? '')],
    );
    const toggle = (v: string) => {
      if (!f.multiple) {
        onChange(f.key, typeof options[0]?.value === 'number' ? +v : v);
        close();
        return;
      }
      const next = new Set(selected);
      next.has(v) ? next.delete(v) : next.add(v);
      onChange(
        f.key,
        options
          .map(o => String(o.value))
          .filter(x => next.has(x))
          .join(';'),
      );
    };
    const rows = options.map(o => {
      const on = selected.has(String(o.value));
      return (
        <Pressable
          key={String(o.value)}
          style={({ pressed }) => [styles.option, pressed && styles.pressed]}
          onPress={() => toggle(String(o.value))}
          accessibilityRole={f.multiple ? 'checkbox' : 'radio'}
          accessibilityState={{ checked: on }}
        >
          <OptionMark on={on} multiple={!!f.multiple} />
          <Text
            style={[styles.optionText, on && styles.optionOn]}
            numberOfLines={2}
          >
            {label(o)}
          </Text>
        </Pressable>
      );
    });
    return loadingOf(f) ? (
      <>
        {rows}
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      </>
    ) : (
      rows
    );
  };

  const thisYear = new Date().getFullYear();

  return (
    <View style={styles.bar}>
      {period ? (
        <TimeRangeSelect
          value={(value[period.key] as TimeRangeKey) || 'this_month'}
          onChange={k => onChange(period.key, k)}
          forMonth={period.kind === 'period' && period.forMonth}
          style={styles.period}
        />
      ) : null}

      {chips.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          keyboardShouldPersistTaps="handled"
        >
          {chips.map(f => {
            if (f.kind === 'toggle') {
              // Bật/tắt: nhãn + công tắc; chạm cả chip hoặc công tắc đều đổi
              const on = value[f.key] === true;
              const flip = () => onChange(f.key, !on);
              return (
                <Pressable
                  key={f.key}
                  onPress={flip}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: on }}
                  style={[styles.chip, styles.toggleChip, on && styles.chipOn]}
                  hitSlop={4}
                >
                  <Text
                    style={[styles.chipText, on && styles.chipTextOn]}
                    numberOfLines={1}
                  >
                    {t(f.labelKey)}
                  </Text>
                  <AppSwitch
                    value={on}
                    onValueChange={flip}
                    accessibilityLabel={t(f.labelKey)}
                  />
                </Pressable>
              );
            }
            const on = isSet(f);
            const missing = f.key === missingKey;
            const clearable =
              on && f.kind === 'lookup' && !f.required && !missing;
            return (
              <Pressable
                key={f.key}
                onPress={() => setOpen(f.key)}
                style={[
                  styles.chip,
                  on && styles.chipOn,
                  missing && styles.chipMissing,
                ]}
                hitSlop={4}
              >
                <Text
                  style={[styles.chipText, on && styles.chipTextOn]}
                  numberOfLines={1}
                >
                  {chipText(f)}
                </Text>
                {clearable ? (
                  <Pressable
                    hitSlop={8}
                    onPress={() => onChange(f.key, [])}
                    accessibilityLabel={t('reports.filter.clear')}
                  >
                    <X size={14} color={colors.primaryDark} />
                  </Pressable>
                ) : (
                  <ChevronDown
                    size={14}
                    color={on ? colors.primaryDark : colors.textSecondary}
                  />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {current?.kind === 'lookup' ? (
        <SearchSelectSheet
          visible
          title={t(current.labelKey)}
          queryKey={current.source.id}
          fetchPage={current.source.fetchPage}
          multiple={current.multiple}
          selected={items(value[current.key])}
          onDone={(list: SelectItem[]) => {
            onChange(current.key, list);
            close();
          }}
          onClose={close}
        />
      ) : null}

      {current?.kind === 'select' ? (
        <BottomSheet visible title={t(current.labelKey)} onClose={close}>
          <ScrollView>{renderOptions(current)}</ScrollView>
        </BottomSheet>
      ) : null}

      {current?.kind === 'year' ? (
        <BottomSheet visible title={t(current.labelKey)} onClose={close}>
          <ScrollView>
            {Array.from({ length: YEAR_SPAN }, (_, i) => thisYear + 1 - i).map(
              y => (
                <Pressable
                  key={y}
                  style={({ pressed }) => [
                    styles.option,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    onChange(current.key, y);
                    close();
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      value[current.key] === y && styles.optionOn,
                    ]}
                  >
                    {y}
                  </Text>
                  {value[current.key] === y ? (
                    <Check size={18} color={colors.primary} />
                  ) : null}
                </Pressable>
              ),
            )}
          </ScrollView>
        </BottomSheet>
      ) : null}
    </View>
  );
};

/**
 * Dấu chọn đặt đầu dòng: nhiều lựa chọn là ô vuông (checkbox),
 * 1 lựa chọn là vòng tròn (radio). Vẽ bằng View, không cần icon thêm.
 */
const OptionMark: React.FC<{ on: boolean; multiple: boolean }> = ({
  on,
  multiple,
}) => (
  <View
    style={[
      styles.mark,
      multiple ? styles.markSquare : styles.markRound,
      on && (multiple ? styles.markSquareOn : styles.markRoundOn),
    ]}
  >
    {on ? (
      multiple ? (
        <Check size={14} color={colors.textOnPrimary} />
      ) : (
        <View style={styles.markDot} />
      )
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  period: { marginHorizontal: spacing.lg },
  chips: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 220,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  toggleChip: { gap: spacing.sm, paddingRight: 6 },
  chipOn: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  chipMissing: { borderColor: colors.danger },
  chipText: { fontSize: 13, color: colors.textSecondary, flexShrink: 1 },
  chipTextOn: { color: colors.primaryDark, fontWeight: '600' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  pressed: { backgroundColor: colors.divider },
  optionText: { flex: 1, fontSize: 15, color: colors.text },
  mark: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  markSquare: { borderRadius: radius.sm },
  markRound: { borderRadius: radius.full },
  markSquareOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  markRoundOn: { borderColor: colors.primary },
  markDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  optionOn: { color: colors.primaryDark, fontWeight: '600' },
  loading: { paddingVertical: spacing.lg },
});
