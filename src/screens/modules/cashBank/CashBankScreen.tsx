import { useSelectedYear } from '@/store/periodStore';
import React, { useCallback, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import {
  Banknote,
  BookOpenText,
  Calendar,
  FolderOpen,
  IconType,
  Landmark,
  Coins,
} from '@/theme/icons';
import { usePermissions } from '@/permissions/usePermissions';
import { useVoucherCounts } from '@/services/voucherService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import type { CashBankScreenProps } from '@/navigation/types';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import {
  CATEGORIES,
  REPORTS,
  TOOLS,
  ToolItem,
  VOUCHER_CODES,
  VOUCHER_TYPES,
  VoucherCode,
  voucherViewPermission,
} from './cashBankConfig';
import {
  Card,
  FlowTile,
  LinkRow,
  SectionHeader,
  SegmentedTabs,
} from '@/components/common';
import { CashBankDashboard } from './dashboard/CashBankDashboard';
import { openCategory as openCategoryScreen } from '@/screens/categories';
import { reportRoute } from '@/screens/reports';

type Props = CashBankScreenProps<'CashBankHome'>;

/**
 * Phân hệ: Tiền mặt - tiền gửi (tab "Nghiệp vụ" của web)
 * 2 tab: "Tổng quan" (dashboard thống kê) và "Nghiệp vụ"
 * (Luồng nghiệp vụ -> Báo cáo -> Danh mục, sắp xếp dọc cho màn hình điện thoại).
 */
export const CashBankScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgUnit = useAuthStore(s => s.selectedOrgUnit);
  const { can } = usePermissions();

  // Chỉ hiện nghiệp vụ / danh mục mà user có quyền (giống filterNodesByPermission của web)
  const visibleCodes = useMemo(
    () => VOUCHER_CODES.filter(c => can(voucherViewPermission(c))),
    [can],
  );
  const visibleTools = useCallback(
    (tools: ToolItem[]) => tools.filter(x => can(x.permission)),
    [can],
  );
  const categories = useMemo(
    () => CATEGORIES.filter(c => can(c.permission)),
    [can],
  );
  const year = useSelectedYear();
  const { counts, loading } = useVoucherCounts(
    visibleCodes,
    'this_month',
    year,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const tabs = useMemo(
    () => [
      { key: 'overview', label: t('cashBank.home.tabOverview') },
      { key: 'operations', label: t('cashBank.home.tabOperations') },
    ],
    [t],
  );
  const overview = tabIndex === 0;

  const now = new Date();
  const monthLabel = t('cashBank.home.month', {
    month: now.getMonth() + 1,
    year,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['voucher'] });
    setRefreshing(false);
  }, [queryClient]);

  const openList = (code: VoucherCode) =>
    navigation.navigate('VoucherList', { code });

  /** Báo cáo đã có trên mobile -> màn hình tương ứng */
  const openReport = (link: (typeof REPORTS)[number]) => {
    const target = reportRoute(link.id, link.filter);
    return target
      ? (navigation as unknown as NavigationProp<ParamListBase>).navigate(
          target.name,
          target.params,
        )
      : comingSoon(link.titleKey);
  };

  /** Danh mục đã có trên mobile -> màn hình tương ứng */
  const openCategory = (id: string, titleKey: string) =>
    openCategoryScreen(
      navigation as unknown as NavigationProp<ParamListBase>,
      id,
    ) || comingSoon(titleKey);

  /** Nghiệp vụ chưa làm trên mobile */
  const comingSoon = (titleKey: string) =>
    appAlert.info(t(titleKey), t('common.comingSoonDesc'));

  const renderTiles = (codes: VoucherCode[]) => (
    <View style={styles.tiles}>
      {codes.map(code => {
        const cfg = VOUCHER_TYPES[code];
        return (
          <FlowTile
            key={code}
            title={t(cfg.titleKey)}
            icon={cfg.icon}
            color={cfg.color}
            tint={cfg.tint}
            count={counts[code]}
            countLoading={loading[code]}
            caption={t('cashBank.home.vouchersThisMonth')}
            onPress={() => openList(code)}
          />
        );
      })}
    </View>
  );

  const renderTools = (tools: ToolItem[], withGap: boolean) => (
    <Card style={withGap ? styles.toolCard : undefined}>
      {tools.map((tool, i) => (
        <LinkRow
          key={tool.id}
          title={t(tool.titleKey)}
          icon={tool.icon}
          color={tool.color}
          tint={tool.tint}
          last={i === tools.length - 1}
          onPress={() =>
            tool.route
              ? navigation.navigate(tool.route)
              : comingSoon(tool.titleKey)
          }
        />
      ))}
    </Card>
  );

  /** 1 nhóm nghiệp vụ; ẩn cả nhóm khi không còn mục nào được phép */
  const renderGroup = (
    titleKey: string,
    icon: IconType,
    groupCodes: VoucherCode[],
    groupTools: ToolItem[],
  ) => {
    const codes = groupCodes.filter(c => visibleCodes.includes(c));
    const tools = visibleTools(groupTools);
    if (!codes.length && !tools.length) {
      return null;
    }
    return (
      <>
        <SectionHeader title={t(titleKey)} icon={icon} />
        {codes.length ? renderTiles(codes) : null}
        {tools.length ? renderTools(tools, codes.length > 0) : null}
      </>
    );
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.hero}>
        <View style={styles.heroRow}>
          <Calendar size={16} color={colors.textOnPrimary} />
          <Text style={styles.heroMonth}>{monthLabel}</Text>
        </View>
        <Text style={styles.heroUnit} numberOfLines={1}>
          {orgUnit ? `${orgUnit.code} - ${orgUnit.name}` : ''}
        </Text>
        <Text style={styles.heroHint}>
          {t(overview ? 'cashBank.home.overviewHint' : 'cashBank.home.hint')}
        </Text>
      </View>

      <SegmentedTabs
        tabs={tabs}
        index={tabIndex}
        onChange={setTabIndex}
        style={styles.tabs}
      />

      {overview ? <CashBankDashboard /> : null}
      {overview ? null : (
        <>
          {renderGroup(
            'cashBank.home.cash',
            Banknote,
            ['PTT', 'PCT'],
            TOOLS.cash,
          )}
          {renderGroup(
            'cashBank.home.bank',
            Landmark,
            ['GBC', 'GBN'],
            TOOLS.bank,
          )}
          {renderGroup('cashBank.home.other', Coins, [], TOOLS.other)}

          <SectionHeader
            title={t('cashBank.home.reports')}
            icon={BookOpenText}
          />
          <Card>
            {REPORTS.map((r, i) => (
              <LinkRow
                key={r.id}
                title={t(r.titleKey)}
                icon={r.icon}
                color={colors.info}
                tint={colors.infoLight}
                last={i === REPORTS.length - 1}
                onPress={() => openReport(r)}
              />
            ))}
          </Card>

          {categories.length ? (
            <>
              <SectionHeader
                title={t('cashBank.home.categories')}
                icon={FolderOpen}
              />
              <Card>
                {categories.map((c, i) => (
                  <LinkRow
                    key={c.id}
                    title={t(c.titleKey)}
                    icon={c.icon}
                    last={i === categories.length - 1}
                    onPress={() => openCategory(c.id, c.titleKey)}
                  />
                ))}
              </Card>
            </>
          ) : null}
        </>
      )}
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
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heroMonth: { color: colors.textOnPrimary, fontSize: 17, fontWeight: '700' },
  heroUnit: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginTop: spacing.xs,
  },
  heroHint: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: spacing.sm,
  },
  tabs: { marginTop: spacing.lg },
  tiles: { flexDirection: 'row', gap: spacing.md },
  toolCard: { marginTop: spacing.md },
});

export default CashBankScreen;
