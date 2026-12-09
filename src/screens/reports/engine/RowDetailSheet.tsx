import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BottomSheet } from '@/components/common';
import { BookOpenText, ChevronRight, FileText } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import type { Metric, Row, RowLayout } from './types';
import { isZeroValue, metricValue, useValueFormat } from './useValueFormat';

export interface DrillOption {
  key: string;
  title: string;
  onPress: () => void;
}

interface Props {
  row: Row | null;
  layout: RowLayout;
  drills: DrillOption[];
  onOpenVoucher?: () => void;
  onClose: () => void;
}

/**
 * Chi tiết 1 dòng báo cáo: toàn bộ số liệu (web hiện thành các cột) +
 * mở chứng từ gốc + chọn báo cáo chi tiết để xem tiếp (web: menu chuột phải).
 */
export const RowDetailSheet: React.FC<Props> = ({
  row,
  layout,
  drills,
  onOpenVoucher,
  onClose,
}) => {
  const { t } = useTranslation();
  const { format, label } = useValueFormat();
  if (!row) {
    return null;
  }

  // Trải phẳng mọi chỉ tiêu theo thứ tự hiển thị, bỏ trùng + bỏ số 0
  const seen = new Set<string>();
  const lines: { key: string; label: string; value: string }[] = [];
  const add = (m: Metric, prefix?: string) => {
    if (seen.has(m.key)) {
      return;
    }
    seen.add(m.key);
    const v = metricValue(row, m);
    if (isZeroValue(v)) {
      return;
    }
    lines.push({
      key: m.key,
      label: prefix ? `${prefix} · ${label(m)}` : label(m),
      value: format(v, m.format),
    });
  };
  layout.primary?.forEach(m => add(m));
  layout.balance?.forEach(m => add(m));
  layout.pairs?.forEach(p => {
    add(p.a, t(p.label));
    add(p.b, t(p.label));
  });
  layout.metrics?.forEach(m => add(m));
  layout.details?.forEach(m => add(m));

  const subtitle = layout.subtitle?.(row);

  return (
    <BottomSheet visible onClose={onClose} maxHeight="85%">
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{layout.title(row)}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

        {lines.length ? (
          <View style={styles.box}>
            {lines.map((l, i) => (
              <View
                key={l.key}
                style={[styles.line, i > 0 && styles.lineBorder]}
              >
                <Text style={styles.lineLabel}>{l.label}</Text>
                <Text style={styles.lineValue} selectable>
                  {l.value}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {onOpenVoucher ? (
          <Pressable
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            onPress={onOpenVoucher}
          >
            <FileText size={18} color={colors.info} />
            <Text style={styles.actionText}>{t('reports.viewVoucher')}</Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}

        {drills.length ? (
          <>
            <Text style={styles.section}>{t('reports.drillTitle')}</Text>
            <View style={styles.box}>
              {drills.map((d, i) => (
                <Pressable
                  key={d.key}
                  style={({ pressed }) => [
                    styles.drill,
                    i > 0 && styles.lineBorder,
                    pressed && styles.pressed,
                  ]}
                  onPress={d.onPress}
                >
                  <BookOpenText size={18} color={colors.primary} />
                  <Text style={styles.actionText}>{d.title}</Text>
                  <ChevronRight size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: -6 },
  box: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  lineBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  lineLabel: { flex: 1, fontSize: 13, color: colors.textSecondary },
  lineValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'right',
    flexShrink: 1,
    fontVariant: ['tabular-nums'],
  },
  section: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: spacing.xs,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  drill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  actionText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  pressed: { opacity: 0.7 },
});
