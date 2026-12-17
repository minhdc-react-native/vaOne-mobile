import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SegmentedTabs } from '@/components/common';
import { useAuthStore } from '@/store/authStore';
import { useSelectedYear } from '@/store/periodStore';
import { colors, radius, spacing } from '@/theme';
import { Calendar } from '@/theme/icons';
import type { MainDrawerScreenProps } from '@/navigation/types';
import {
  OverviewDashboard,
  useOverviewDashboard,
} from './dashboard/OverviewDashboard';

type Props = MainDrawerScreenProps<'Home'>;

/**
 * Phân hệ: Trang chủ — dashboard tổng thể của 5 phân hệ
 * (Tiền, Mua hàng, Bán hàng, Tồn kho, Tài sản), 2 tab:
 * "Tổng quan" (chạm ô chỉ số để mở phân hệ) và "Cần chú ý" (cảnh báo).
 */
export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const orgUnit = useAuthStore(s => s.selectedOrgUnit);
  const year = useSelectedYear();
  const name = user?.name || user?.userName || '';
  const now = new Date();
  const [tab, setTab] = useState(0);
  // Cùng query key với dashboard bên dưới -> chỉ đọc cache, không gọi thêm
  const { snapshot } = useOverviewDashboard(year);
  const alertCount = snapshot?.data.alerts.length ?? 0;
  const tabs = useMemo(
    () => [
      { key: 'overview', label: t('cashBank.home.tabOverview') },
      {
        key: 'alerts',
        label: alertCount
          ? t('dashboard.alertsTab', { count: alertCount })
          : t('dashboard.alertsTitle'),
      },
    ],
    [alertCount, t],
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.greeting} numberOfLines={1}>
          {t('dashboard.overview.greeting', { name })}
        </Text>
        <Text style={styles.unit} numberOfLines={1}>
          {orgUnit ? `${orgUnit.code} - ${orgUnit.name}` : ''}
        </Text>
        <View style={styles.row}>
          <Calendar size={14} color={colors.textOnPrimary} />
          <Text style={styles.month}>
            {t('cashBank.home.month', { month: now.getMonth() + 1, year })}
          </Text>
        </View>
      </View>
      <SegmentedTabs
        tabs={tabs}
        index={tab}
        onChange={setTab}
        style={styles.tabs}
      />
      <OverviewDashboard
        view={tab === 1 ? 'alerts' : 'overview'}
        onOpenModule={route => navigation.navigate(route)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  hero: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  greeting: { color: colors.textOnPrimary, fontSize: 18, fontWeight: '700' },
  unit: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginTop: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  month: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  tabs: { marginTop: spacing.lg },
});

export default HomeScreen;
