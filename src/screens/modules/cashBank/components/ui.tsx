import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { cardShadow } from '@/components/common/blocks';
import { IconType } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import type { VoucherStatus } from '@/types/voucher';

/**
 * Khối UI riêng của phân hệ Tiền mặt - tiền gửi.
 * Khối dùng chung (Card, Chip, SectionHeader, LinkRow) ở `@/components/common`.
 */

/** Ô nghiệp vụ chính (Phiếu thu, Phiếu chi, Báo có, Báo nợ) */
export const FlowTile: React.FC<{
  title: string;
  icon: IconType;
  color: string;
  tint: string;
  count?: number;
  countLoading?: boolean;
  caption: string;
  onPress: () => void;
}> = ({
  title,
  icon: Icon,
  color,
  tint,
  count,
  countLoading,
  caption,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
  >
    <View style={[styles.tileIcon, { backgroundColor: tint }]}>
      <Icon size={22} color={color} />
    </View>
    <Text style={styles.tileTitle} numberOfLines={2}>
      {title}
    </Text>
    <View style={styles.tileFooter}>
      {countLoading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text style={[styles.tileCount, { color }]}>{count ?? '—'}</Text>
      )}
      <Text style={styles.tileCaption} numberOfLines={1}>
        {caption}
      </Text>
    </View>
  </Pressable>
);

export const StatusBadge: React.FC<{ status: VoucherStatus }> = ({
  status,
}) => {
  const { t } = useTranslation();
  const posted = status === 1;
  return (
    <Text
      style={[styles.badge, posted ? styles.badgePosted : styles.badgeDraft]}
    >
      {t(posted ? 'cashBank.status.posted' : 'cashBank.status.draft')}
    </Text>
  );
};

const styles = StyleSheet.create({
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  tile: {
    flex: 1,
    minHeight: 132,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...cardShadow,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.sm,
  },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
    marginTop: 'auto',
    paddingTop: spacing.sm,
  },
  tileCount: { fontSize: 20, fontWeight: '700' },
  tileCaption: { flex: 1, fontSize: 12, color: colors.textMuted },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  badgePosted: { color: colors.success, backgroundColor: colors.successLight },
  badgeDraft: { color: colors.warning, backgroundColor: colors.warningLight },
});
