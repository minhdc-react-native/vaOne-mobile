import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import { ArrowLeftRight, LogOut, Settings } from '@/theme/icons';
import { LanguageSwitcher } from '@/components/common';
import { MENU_ITEMS } from '@/constants/menu';
import {
  PERMISSIONS_QUERY_KEY,
  usePermissions,
} from '@/permissions/usePermissions';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';

export const CustomDrawerContent: React.FC<DrawerContentComponentProps> = ({
  state,
  navigation,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const user = useAuthStore(s => s.user);
  const org = useAuthStore(s => s.selectedOrg);
  const orgUnit = useAuthStore(s => s.selectedOrgUnit);
  const setSelectedOrgUnit = useAuthStore(s => s.setSelectedOrgUnit);
  const displayName = user?.name || user?.userName || '—';
  const activeRoute = state.routes[state.index]?.name;
  // Menu = các phân hệ đã được MainDrawerNavigator lọc theo quyền
  const items = MENU_ITEMS.filter(i => state.routeNames.includes(i.route));
  const { loaded } = usePermissions();
  const queryClient = useQueryClient();
  const fetchingPermissions =
    useIsFetching({ queryKey: [PERMISSIONS_QUERY_KEY] }) > 0;
  const retryPermissions = () =>
    queryClient.refetchQueries({ queryKey: [PERMISSIONS_QUERY_KEY] });

  const onLogout = () =>
    appAlert.alert(t('common.logout'), t('common.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.ok'),
        style: 'destructive',
        onPress: () => authService.logout(),
      },
    ]);

  /** Bỏ ĐVCS đang chọn -> RootNavigator quay về màn Chọn đơn vị làm việc (chọn sẵn ĐVCS vừa dùng) */
  const onSwitchOrgUnit = () => setSelectedOrgUnit(null);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {displayName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.userName} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {org?.name ?? ''}
            {org?.taxCode ? ` · ${org.taxCode}` : ''}
          </Text>
          {orgUnit && org && org.orgUnitCount > 1 ? (
            <Text style={styles.company} numberOfLines={1}>
              {orgUnit.code} - {orgUnit.name}
            </Text>
          ) : null}
        </View>
      </View>
      <Pressable
        style={({ pressed }) => [styles.switch, pressed && styles.itemPressed]}
        onPress={onSwitchOrgUnit}
      >
        <ArrowLeftRight size={16} color={colors.primaryDark} />
        <Text style={styles.switchText}>{t('common.switchOrgUnit')}</Text>
      </Pressable>
      <DrawerContentScrollView
        contentContainerStyle={styles.menu}
        showsVerticalScrollIndicator={false}
      >
        {items.map(item => {
          const focused = activeRoute === item.route;
          const Icon = item.icon;
          return (
            <Pressable
              key={item.route}
              onPress={() => navigation.navigate(item.route)}
              style={({ pressed }) => [
                styles.item,
                focused && styles.itemActive,
                pressed && !focused && styles.itemPressed,
              ]}
            >
              <Icon
                size={20}
                color={focused ? colors.primaryDark : colors.textSecondary}
              />
              <Text style={[styles.itemText, focused && styles.itemTextActive]}>
                {t(item.titleKey)}
              </Text>
            </Pressable>
          );
        })}
        {!loaded ? (
          fetchingPermissions ? (
            <View style={styles.permRow}>
              <ActivityIndicator size="small" color={colors.textMuted} />
              <Text style={styles.permText}>{t('permissions.loading')}</Text>
            </View>
          ) : (
            <Pressable style={styles.permRow} onPress={retryPermissions}>
              <Text style={[styles.permText, styles.permError]}>
                {t('permissions.loadError')}
              </Text>
            </Pressable>
          )
        ) : null}
      </DrawerContentScrollView>

      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}
      >
        <View style={styles.row}>
          <Text style={styles.footerLabel}>{t('common.language')}</Text>
          <LanguageSwitcher />
        </View>
        <View style={styles.row}>
          <Pressable
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            onPress={() => {
              navigation.closeDrawer();
              navigation.getParent()?.navigate('Settings');
            }}
            accessibilityRole="button"
          >
            <Settings size={18} color={colors.textSecondary} />
            <Text style={styles.settingsText}>{t('settings.title')}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            onPress={onLogout}
            accessibilityRole="button"
          >
            <LogOut size={18} color={colors.danger} />
            <Text style={styles.logoutText}>{t('common.logout')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  userName: { color: '#fff', fontSize: 16, fontWeight: '600' },
  company: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  switch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  switchText: { color: colors.primaryDark, fontSize: 14, fontWeight: '600' },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  permText: { flex: 1, fontSize: 13, color: colors.textMuted },
  permError: { color: colors.danger },
  menu: { paddingTop: spacing.sm, paddingHorizontal: spacing.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    marginVertical: 1,
  },
  itemActive: { backgroundColor: colors.primaryLight },
  itemPressed: { backgroundColor: colors.divider },
  itemText: { fontSize: 15, color: colors.text },
  itemTextActive: { color: colors.primaryDark, fontWeight: '600' },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLabel: { fontSize: 14, color: colors.textSecondary },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  settingsText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  logoutText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});
