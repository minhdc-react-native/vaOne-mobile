import React, { memo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { SwipeAction, SwipeableRow } from '@/components/common';
import { ChevronRight } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import type { AccountRow as Row } from '@/utils/accountTree';

interface Props {
  row: Row;
  /** Thụt lề theo cấp (tắt khi đang tìm kiếm cho dễ đọc) */
  indent: boolean;
  deleting?: boolean;
  onPress: (row: Row) => void;
  /** Nút hiện ra khi vuốt dòng sang trái (Xem / Sửa / Xóa) */
  actions?: SwipeAction<Row>[];
}

const INDENT = 16;
const NO_ACTIONS: SwipeAction<Row>[] = [];

/** 1 dòng trong cây tài khoản */
export const AccountRow = memo<Props>(
  ({ row, indent, deleting, onPress, actions = NO_ACTIONS }) => {
    const { t } = useTranslation();
    const { account: a, level, hasChildren } = row;

    return (
      <SwipeableRow item={row} actions={actions} enabled={!deleting}>
        <Pressable
          onPress={() => onPress(row)}
          disabled={deleting}
          style={({ pressed }) => [
            styles.row,
            { paddingLeft: spacing.lg + (indent ? level * INDENT : 0) },
            pressed && styles.pressed,
            deleting && styles.deleting,
          ]}
        >
          <View style={styles.body}>
            <View style={styles.line}>
              <Text
                style={[
                  styles.code,
                  hasChildren && styles.bold,
                  !a.isActive && styles.muted,
                ]}
                numberOfLines={1}
              >
                {a.code}
              </Text>
              <Text style={styles.type} numberOfLines={1}>
                {t(`account.accountType.${a.accountType}`)}
              </Text>
              {!a.isActive ? (
                <Text style={styles.inactive}>
                  {t('account.status.inactive')}
                </Text>
              ) : null}
            </View>
            <Text
              style={[
                styles.name,
                hasChildren && styles.bold,
                !a.isActive && styles.muted,
              ]}
              numberOfLines={2}
            >
              {a.name}
            </Text>
          </View>
          {deleting ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <ChevronRight size={16} color={colors.textMuted} />
          )}
        </Pressable>
      </SwipeableRow>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.lg,
    paddingVertical: spacing.md - 2,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.divider },
  deleting: { opacity: 0.5 },
  body: { flex: 1, gap: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  code: { fontSize: 15, fontWeight: '600', color: colors.text },
  bold: { fontWeight: '700' },
  muted: { color: colors.textMuted },
  name: { fontSize: 14, color: colors.textSecondary },
  type: {
    fontSize: 11,
    color: colors.textSecondary,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  inactive: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.warning,
    backgroundColor: colors.warningLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
});
