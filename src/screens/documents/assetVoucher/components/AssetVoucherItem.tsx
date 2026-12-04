import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { DocumentTypeConfig } from '@/constants/documentTypes';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { colors, radius, spacing } from '@/theme';
import type { FixedAssetVoucher } from '@/types/fixedAsset';
import { formatDate } from '@/utils/format';

interface Props {
  item: FixedAssetVoucher;
  type: DocumentTypeConfig;
  showDateHeader: boolean;
  onPress: (item: FixedAssetVoucher) => void;
  onLongPress?: (item: FixedAssetVoucher) => void;
  deleting?: boolean;
}

/** 1 dòng chứng từ tài sản / công cụ: số CT, lý do, người giao / nhận, tổng tiền */
export const AssetVoucherItem = memo<Props>(
  ({ item, type, showDateHeader, onPress, onLongPress, deleting }) => {
    const { t } = useTranslation();
    const { money } = useNumberFormat();
    const Icon = type.icon;
    const people = [item.handoverPerson, item.receiverPerson]
      .filter(Boolean)
      .join(' → ');

    return (
      <View>
        {showDateHeader ? (
          <Text style={styles.dateHeader}>{formatDate(item.voucherDate)}</Text>
        ) : null}
        <Pressable
          onPress={() => onPress(item)}
          onLongPress={onLongPress ? () => onLongPress(item) : undefined}
          disabled={deleting}
          style={({ pressed }) => [
            styles.card,
            pressed && styles.pressed,
            deleting && styles.deleting,
          ]}
        >
          <View style={[styles.icon, { backgroundColor: type.tint }]}>
            <Icon size={18} color={type.color} />
          </View>
          <View style={styles.body}>
            <View style={styles.line}>
              <Text style={styles.no} numberOfLines={1}>
                {item.voucherNo}
              </Text>
              {item.totalAmount ? (
                <Text style={styles.amount}>{money(item.totalAmount)}</Text>
              ) : null}
            </View>
            {item.reason ? (
              <Text style={styles.reason} numberOfLines={2}>
                {item.reason}
              </Text>
            ) : null}
            {people ? (
              <Text style={styles.meta} numberOfLines={1}>
                {people}
              </Text>
            ) : item.minutesNo ? (
              <Text style={styles.meta} numberOfLines={1}>
                {t('documents.asset.minutes', {
                  no: item.minutesNo,
                  date: formatDate(item.minutesDate),
                })}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  dateHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
    marginLeft: spacing.xs,
  },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  deleting: { opacity: 0.4 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, minWidth: 0, gap: 2 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  no: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  reason: { fontSize: 13, color: colors.textSecondary },
  meta: { fontSize: 12, color: colors.textMuted },
});
