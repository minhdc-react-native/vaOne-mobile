import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { colors, radius, spacing } from '@/theme';
import type { AssetVoucherLine } from '../assetVoucherLines';

interface Props {
  line: AssetVoucherLine;
  index: number;
  first: boolean;
  last: boolean;
}

/** 1 dòng chi tiết chứng từ tài sản / công cụ — nội dung theo nghiệp vụ */
export const AssetVoucherLineRow = memo<Props>(
  ({ line, index, first, last }) => {
    const { t } = useTranslation();
    const { money, fmt } = useNumberFormat();
    const k = (key: string, o?: Record<string, unknown>) =>
      t(`documents.asset.line.${key}`, o);
    const m = (v?: number | null) => money(v, undefined, { keepZero: true });
    const q = (v?: number | null) => fmt(v, 'quantity', { keepZero: true });

    let right = '';
    const meta: string[] = [];
    switch (line.kind) {
      case 'transfer': {
        const d = line.d;
        meta.push(
          k('departments', {
            from: d.fromDepartmentCode || '—',
            to: d.toDepartmentCode || '—',
          }),
        );
        if (d.transferQuantity != null) {
          meta.push(k('transferQty', { qty: q(d.transferQuantity) }));
        }
        meta.push(
          k('allocation', {
            pct: fmt(d.allocationPercent, 'ratio', { keepZero: true }),
            account: d.expenseAccountCode || '—',
          }),
        );
        if (d.description) {
          meta.push(d.description);
        }
        break;
      }
      case 'revaluation': {
        const d = line.d;
        right = m(d.remainingValueDifference);
        meta.push(
          k('remainingValue', {
            before: m(d.remainingValueBefore),
            after: m(d.remainingValueAfter),
          }),
        );
        meta.push(
          k('remainingMonths', {
            before: d.remainingMonthsBefore ?? 0,
            after: d.remainingMonthsAfter ?? 0,
          }),
        );
        meta.push(k('monthlyAfter', { value: m(d.monthlyAmountAfter) }));
        break;
      }
      case 'liquidation': {
        const d = line.d;
        right = m(d.remainingValue);
        meta.push(k('originalCost', { value: m(d.originalCost) }));
        meta.push(k('accumulated', { value: m(d.accumulatedDepreciation) }));
        if (d.decreaseQuantity != null) {
          meta.push(k('decreaseQty', { qty: q(d.decreaseQuantity) }));
        }
        break;
      }
      case 'inventory': {
        const d = line.d;
        right = m(d.remainingValue);
        meta.push(
          k('quantities', {
            book: q(d.accountingQuantity),
            counted: q(d.countedQuantity),
            diff: q(d.differenceQuantity),
          }),
        );
        break;
      }
    }
    const department =
      line.kind !== 'transfer' ? line.d.departmentCode : undefined;
    const note = line.kind !== 'transfer' ? line.d.note : undefined;

    return (
      <View
        style={[
          styles.line,
          first && styles.first,
          last ? styles.last : styles.divider,
        ]}
      >
        <View style={styles.top}>
          <Text style={styles.index}>{index}</Text>
          <Text style={styles.code} numberOfLines={1}>
            {line.d.fixedAssetCode || '—'}
          </Text>
          {right ? <Text style={styles.amount}>{right}</Text> : null}
        </View>
        <View style={styles.body}>
          {line.d.fixedAssetName ? (
            <Text style={styles.name}>{line.d.fixedAssetName}</Text>
          ) : null}
          {department ? (
            <Text style={styles.meta}>
              {k('department', { code: department })}
            </Text>
          ) : null}
          {meta.map((s, i) => (
            <Text key={i} style={styles.meta}>
              {s}
            </Text>
          ))}
          {note ? <Text style={styles.note}>{note}</Text> : null}
        </View>
      </View>
    );
  },
);

const INDEX_WIDTH = 28;

const styles = StyleSheet.create({
  line: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
  },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  index: {
    width: INDEX_WIDTH,
    fontSize: 12,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  code: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  body: { marginLeft: INDEX_WIDTH + spacing.sm, gap: 2, marginTop: 2 },
  name: { fontSize: 14, color: colors.text },
  meta: {
    fontSize: 12,
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  note: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
});
