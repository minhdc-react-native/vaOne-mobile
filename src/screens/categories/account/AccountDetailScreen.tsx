import React, { useLayoutEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, Minus, Pencil, Trash2 } from '@/theme/icons';
import { AppButton } from '@/components/common';
import { useAccountDetail, useAccountTree } from '@/services/accountService';
import { colors, radius, spacing } from '@/theme';
import type { CategoryScreenProps } from '@/navigation/types';
import { ACCOUNT_TRACK_FLAGS } from '@/types/account';
import { flattenAccountTree } from '@/utils/accountTree';
import { formatDate } from '@/utils/format';
import { Card, SectionHeader } from '@/components/common';
import { useAccountActions } from './hooks/useAccountActions';

type Props = CategoryScreenProps<'AccountDetail'>;

const InfoRow: React.FC<{ label: string; value?: string | null }> = ({
  label,
  value,
}) =>
  value ? (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  ) : null;

const Badge: React.FC<{ label: string; color: string; tint: string }> = ({
  label,
  color,
  tint,
}) => (
  <Text style={[styles.badge, { color, backgroundColor: tint }]}>{label}</Text>
);

/** Xem tài khoản (chỉ đọc) + nút Sửa ở header, Xóa ở cuối màn */
const AccountDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { id } = route.params;
  const {
    data: a,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useAccountDetail(id);
  const { canEdit, canDelete, confirmDelete, isDeleting } = useAccountActions();

  // Cây tài khoản (thường đã có trong cache từ màn danh sách) để biết TK mẹ và TK con
  const tree = useAccountTree();
  const node = useMemo(
    () => flattenAccountTree(tree.data).find(r => r.account.id === id)?.account,
    [tree.data, id],
  );
  const parent = useMemo(
    () =>
      a?.parentId
        ? flattenAccountTree(tree.data).find(r => r.account.id === a.parentId)
            ?.account
        : undefined,
    [tree.data, a?.parentId],
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: a?.code ?? route.params.code ?? t('account.title'),
      headerRight: canEdit
        ? () => (
            <Pressable
              onPress={() => navigation.navigate('AccountEdit', { id })}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('account.actions.edit')}
            >
              <Pencil size={20} color={colors.textOnPrimary} />
            </Pressable>
          )
        : undefined,
    });
  }, [a?.code, canEdit, id, navigation, route.params.code, t]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isError || !a) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>
          {(error as Error)?.message || t('common.loadError')}
        </Text>
        <AppButton
          title={t('common.retry')}
          variant="outline"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => {
            refetch();
          }}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.hero}>
        <Text style={styles.heroCode}>{a.code}</Text>
        <Text style={styles.heroName}>{a.name}</Text>
        <View style={styles.badges}>
          <Badge
            label={t(`account.accountType.${a.accountType}`)}
            color={colors.info}
            tint={colors.infoLight}
          />
          <Badge
            label={t(a.isEndItem ? 'account.detail' : 'account.parent')}
            color={colors.textSecondary}
            tint={colors.background}
          />
          <Badge
            label={t(
              a.isActive ? 'account.status.active' : 'account.status.inactive',
            )}
            color={a.isActive ? colors.success : colors.warning}
            tint={a.isActive ? colors.successLight : colors.warningLight}
          />
          {a.isDefault ? (
            <Badge
              label={t('account.system')}
              color={colors.purple}
              tint={colors.purpleLight}
            />
          ) : null}
        </View>
      </Card>

      <SectionHeader title={t('account.sections.info')} />
      <Card style={styles.info}>
        <InfoRow
          label={t('account.fields.englishName')}
          value={a.englishName}
        />
        <InfoRow
          label={t('account.fields.parent')}
          value={parent ? `${parent.code} - ${parent.name}` : undefined}
        />
        <InfoRow
          label={t('account.fields.description')}
          value={a.description}
        />
        <InfoRow
          label={t('account.fields.isForeignCurrency')}
          value={t(a.isForeignCurrency ? 'common.yes' : 'common.no')}
        />
      </Card>

      <SectionHeader title={t('account.sections.track')} />
      <Card>
        {ACCOUNT_TRACK_FLAGS.map((flag, i) => {
          const on = !!a[flag];
          return (
            <View
              key={flag}
              style={[
                styles.flagRow,
                i < ACCOUNT_TRACK_FLAGS.length - 1 && styles.divider,
              ]}
            >
              <Text style={[styles.flagLabel, !on && styles.flagOff]}>
                {t(`account.fields.${flag}`)}
              </Text>
              {on ? (
                <Check size={18} color={colors.success} />
              ) : (
                <Minus size={18} color={colors.textMuted} />
              )}
            </View>
          );
        })}
      </Card>

      {a.userNewCode || a.userEditCode ? (
        <>
          <SectionHeader title={t('account.sections.audit')} />
          <Card style={styles.info}>
            <InfoRow
              label={t('account.fields.userNewCode')}
              value={a.userNewCode}
            />
            <InfoRow
              label={t('account.fields.dateNew')}
              value={formatDate(a.dateNew)}
            />
            <InfoRow
              label={t('account.fields.userEditCode')}
              value={a.userEditCode}
            />
            <InfoRow
              label={t('account.fields.dateEdit')}
              value={formatDate(a.dateEdit)}
            />
          </Card>
        </>
      ) : null}

      {canDelete ? (
        <Pressable
          onPress={() =>
            confirmDelete({ ...a, children: node?.children }, () =>
              navigation.goBack(),
            )
          }
          disabled={isDeleting}
          style={({ pressed }) => [
            styles.deleteBtn,
            (pressed || isDeleting) && styles.deletePressed,
          ]}
        >
          {isDeleting ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <>
              <Trash2 size={18} color={colors.danger} />
              <Text style={styles.deleteText}>
                {t('account.actions.deleteButton')}
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  error: { color: colors.danger, textAlign: 'center', fontSize: 14 },
  hero: { padding: spacing.lg },
  heroCode: { fontSize: 24, fontWeight: '800', color: colors.primaryDark },
  heroName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.xs,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  info: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  infoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  infoLabel: { width: 128, fontSize: 13, color: colors.textSecondary },
  infoValue: { flex: 1, fontSize: 14, color: colors.text },
  flagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  flagLabel: { fontSize: 14, color: colors.text },
  flagOff: { color: colors.textMuted },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 48,
    marginTop: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  deletePressed: { backgroundColor: colors.dangerLight },
  deleteText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});

export default AccountDetailScreen;
