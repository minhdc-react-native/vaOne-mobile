import React, { memo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, ChevronRight } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import type { OrgUnitDto } from '@/types/auth';
import {
  CompanyView,
  companyInitials,
  unitLabel,
} from '@/utils/orgSelect';

interface Props {
  company: CompanyView;
  expanded: boolean;
  /** Id ĐVCS dùng gần nhất nếu thuộc công ty này, không thì null (chỉ để đánh dấu, giữ memo ổn định) */
  currentId: string | null;
  /** Id ĐVCS đang vào (chờ tải ngoại tệ) nếu thuộc công ty này */
  pendingId: string | null;
  disabled: boolean;
  searching: boolean;
  onToggle: (taxCode: string) => void;
  /** Chạm mã ĐVCS (hoặc thẻ công ty chỉ có 1 ĐVCS) là vào làm việc luôn */
  onEnter: (unitId: string) => void;
}

/** Thẻ công ty (gom theo MST) + lưới mã ĐVCS 2 cột */
export const CompanyCard = memo<Props>(
  ({
    company,
    expanded,
    currentId,
    pendingId,
    disabled,
    searching,
    onToggle,
    onEnter,
  }) => {
    const { t } = useTranslation();
    const total = company.units.length;
    const shown = company.visibleUnits.length;
    const single = total === 1;
    const active = !!currentId;

    const onPressHeader = () =>
      single ? onEnter(company.units[0].id) : onToggle(company.taxCode);

    let meta = t('selectCompany.unitCount', { count: total });
    if (single) {
      meta = t('selectCompany.singleUnitHint');
    } else if (searching && shown < total) {
      meta = t('selectCompany.matchCount', { matched: shown, count: total });
    }

    return (
      <View style={[styles.card, active && styles.cardActive]}>
        <Pressable
          onPress={onPressHeader}
          disabled={disabled}
          style={({ pressed }) => [styles.header, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityState={single ? undefined : { expanded }}
        >
          <View style={[styles.avatar, active && styles.avatarActive]}>
            <Text style={[styles.avatarText, active && styles.avatarTextActive]}>
              {companyInitials(company.companyName)}
            </Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={2}>
              {company.companyName}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {t('selectCompany.taxCode')}{' '}
              <Text style={styles.taxCode}>{company.taxCode}</Text>
              {' · '}
              {meta}
            </Text>
          </View>
          {single && pendingId ? (
            <ActivityIndicator color={colors.primary} />
          ) : single ? (
            <ChevronRight size={18} color={colors.textMuted} />
          ) : (
            <ChevronDown
              size={18}
              color={colors.textSecondary}
              style={expanded ? styles.chevronUp : undefined}
            />
          )}
        </Pressable>

        {expanded && !single ? (
          <View style={styles.body}>
            <Text style={styles.bodyTitle}>
              {t('selectCompany.unitsHeader', { count: shown })}
            </Text>
            <View style={styles.grid}>
              {company.visibleUnits.map(unit => (
                <UnitChip
                  key={unit.id}
                  unit={unit}
                  label={unitLabel(unit, company.companyName)}
                  current={unit.id === currentId}
                  pending={unit.id === pendingId}
                  disabled={disabled}
                  onEnter={onEnter}
                />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    );
  },
);

interface ChipProps {
  unit: OrgUnitDto;
  label: string;
  current: boolean;
  pending: boolean;
  disabled: boolean;
  onEnter: (unitId: string) => void;
}

const UnitChip: React.FC<ChipProps> = ({
  unit,
  label,
  current,
  pending,
  disabled,
  onEnter,
}) => (
  <Pressable
    onPress={() => onEnter(unit.id)}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityState={{ selected: current, busy: pending }}
    style={({ pressed }) => [
      styles.chip,
      current && styles.chipCurrent,
      pressed && styles.chipPressed,
    ]}
  >
    <View style={styles.chipTop}>
      <Text
        style={[styles.code, current && styles.codeCurrent]}
        numberOfLines={1}
      >
        {unit.code}
      </Text>
      {pending ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : current ? (
        <Check size={14} color={colors.primary} strokeWidth={3} />
      ) : null}
    </View>
    {label ? (
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    ) : null}
  </Pressable>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardActive: { borderColor: colors.primaryBorder, borderWidth: 1.5 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md + 2,
  },
  pressed: { backgroundColor: colors.divider },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarActive: { backgroundColor: colors.primary },
  avatarText: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  avatarTextActive: { color: colors.textOnPrimary },
  name: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    color: colors.text,
  },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  taxCode: {
    color: colors.text,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  chevronUp: { transform: [{ rotate: '180deg' }] },
  body: {
    paddingHorizontal: spacing.md + 2,
    paddingBottom: spacing.md + 2,
  },
  bodyTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  chip: {
    width: '48.5%',
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: spacing.md - 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipCurrent: {
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryLight,
  },
  chipPressed: { backgroundColor: colors.divider },
  chipTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  code: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  codeCurrent: { color: colors.primaryDark },
  label: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
});
