import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SwipeAction, SwipeableRow } from '@/components/common';
import type { DocumentTypeConfig } from '@/constants/documentTypes';
import { useNumberFormat } from '@/hooks/useNumberFormat';
import { colors, radius, spacing } from '@/theme';
import type { FixedAsset } from '@/types/fixedAsset';

const NO_ACTIONS: SwipeAction<FixedAsset>[] = [];

interface Props {
  item: FixedAsset;
  type: DocumentTypeConfig;
  onPress: (item: FixedAsset) => void;
  /** Nút hiện ra khi vuốt dòng sang trái (Xem / Xóa...) */
  actions?: SwipeAction<FixedAsset>[];
  deleting?: boolean;
}

/** 1 tài sản / công cụ trong sổ: mã, tên, phòng ban, nguyên giá, giá trị còn lại */
export const AssetItem = memo<Props>(
  ({ item, type, onPress, actions = NO_ACTIONS, deleting }) => {
    const { t } = useTranslation();
    const { money } = useNumberFormat();
    const Icon = type.icon;
    const tool = item.type === 2;

    return (
      <SwipeableRow
        item={item}
        actions={actions}
        enabled={!deleting}
        style={styles.swipe}
      >
        <Pressable
          onPress={() => onPress(item)}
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
              <Text style={styles.code} numberOfLines={1}>
                {item.code}
              </Text>
              <Text style={styles.amount}>
                {money(item.originalCost, undefined, { keepZero: true })}
              </Text>
            </View>
            <Text style={styles.name} numberOfLines={2}>
              {item.name}
            </Text>
            <View style={styles.line}>
              <Text style={styles.meta} numberOfLines={1}>
                {[item.departmentCode, item.voucherNo]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <Text style={styles.meta}>
                {t('documents.asset.remainingShort')}{' '}
                {money(item.remainingValue, undefined, { keepZero: true })}
              </Text>
            </View>
            {tool && item.quantity ? (
              <Text style={styles.meta}>
                {t('documents.asset.quantityShort', {
                  qty: item.quantity,
                  unit: item.unitCode ?? '',
                })}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </SwipeableRow>
    );
  },
);

const styles = StyleSheet.create({
  swipe: { marginBottom: spacing.sm, borderRadius: radius.lg },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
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
  code: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  name: { fontSize: 14, color: colors.text },
  meta: {
    fontSize: 12,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
});
