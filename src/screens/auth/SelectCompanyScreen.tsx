import React, {
  useCallback,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { appAlert } from '@/components/common/appAlert';
import { AppButton, WaveHeader } from '@/components/common';
import { CompanyCard } from '@/components/auth/CompanyCard';
import { LogOut, RefreshCw, Search } from '@/theme/icons';
import { authService } from '@/services/authService';
import { orgUnitService, useMyCompanies } from '@/services/orgUnitService';
import { useAuthStore } from '@/store/authStore';
import { colors, radius, spacing } from '@/theme';
import { CompanyView, filterCompanies, findUnit } from '@/utils/orgSelect';
import type { RootStackScreenProps } from '@/navigation/types';

/** Sóng nối tiếp dưới header đỏ (header phủ cả thanh trạng thái) */
const WAVE_HEIGHT = 56;
const AMPLITUDE = 56;

/**
 * Chọn đơn vị làm việc (gộp web /select-company + /select-org-unit vào 1 màn):
 * thẻ công ty gom theo MST, mở thẻ thấy lưới mã ĐVCS 2 cột, chạm mã là vào làm việc luôn.
 * Công ty chỉ có 1 ĐVCS -> chạm thẻ là vào luôn. RootNavigator tự chuyển sang Main.
 */
const SelectCompanyScreen: React.FC<
  RootStackScreenProps<'SelectCompany'>
> = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const user = useAuthStore(s => s.user);
  const selectedOrg = useAuthStore(s => s.selectedOrg);
  const lastOrgUnitId = useAuthStore(s => s.lastOrgUnitId);
  const setSelectedOrg = useAuthStore(s => s.setSelectedOrg);
  const setSelectedOrgUnit = useAuthStore(s => s.setSelectedOrgUnit);
  const {
    data: companies = [],
    isLoading,
    isError,
    refetch,
  } = useMyCompanies();

  const [keyword, setKeyword] = useState('');
  const deferredKeyword = useDeferredValue(keyword);
  const searching = deferredKeyword.trim().length > 0;
  /** undefined = người dùng chưa đụng tới -> mở sẵn theo công ty / ĐVCS gần nhất */
  const [expandedState, setExpanded] = useState<string | null | undefined>();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const pendingRef = useRef(false);

  /** ĐVCS dùng gần nhất: mở sẵn công ty của nó và đánh dấu */
  const current = useMemo(
    () => findUnit(companies, lastOrgUnitId),
    [companies, lastOrgUnitId],
  );
  const expanded =
    expandedState !== undefined
      ? expandedState
      : current?.company.taxCode ??
      selectedOrg?.taxCode ??
      (companies.length === 1 ? companies[0].taxCode : null);

  const visible = useMemo(
    () => filterCompanies(companies, deferredKeyword),
    [companies, deferredKeyword],
  );
  const unitTotal = useMemo(
    () => companies.reduce((n, c) => n + c.units.length, 0),
    [companies],
  );

  const enter = useCallback(
    async (unitId: string) => {
      const found = findUnit(companies, unitId);
      if (!found || pendingRef.current) {
        return;
      }
      pendingRef.current = true;
      setPendingId(unitId);
      try {
        const { company, unit } = found;
        const selected = await orgUnitService.toSelected(unit);
        setSelectedOrg({
          id: company.taxCode,
          name: company.companyName,
          taxCode: company.taxCode,
          orgUnitCount: company.units.length,
        });
        setSelectedOrgUnit(selected);
      } finally {
        pendingRef.current = false;
        setPendingId(null);
      }
    },
    [companies, setSelectedOrg, setSelectedOrgUnit],
  );

  // Mỗi lần chỉ mở 1 công ty; tính từ `expanded` (kể cả giá trị mở sẵn)
  const toggle = useCallback(
    (taxCode: string) => setExpanded(expanded === taxCode ? null : taxCode),
    [expanded],
  );

  const onLogout = () =>
    appAlert.alert(t('common.logout'), t('common.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.ok'),
        style: 'destructive',
        onPress: () => authService.logout(),
      },
    ]);

  const renderItem: ListRenderItem<CompanyView> = ({ item }) => {
    const owns = current?.company.taxCode === item.taxCode;
    return (
      <CompanyCard
        company={item}
        expanded={searching || expanded === item.taxCode}
        currentId={owns ? current.unit.id : null}
        pendingId={
          pendingId && item.units.some(u => u.id === pendingId)
            ? pendingId
            : null
        }
        disabled={!!pendingId}
        searching={searching}
        onToggle={toggle}
        onEnter={enter}
      />
    );
  };

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.centerText}>{t('common.loading')}</Text>
        </View>
      );
    }
    if (isError) {
      return (
        <View style={styles.center}>
          <Text style={[styles.centerText, styles.errorText]}>
            {t('common.loadError')}
          </Text>
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={() => refetch()}
            style={styles.retry}
          />
        </View>
      );
    }
    return (
      <View style={styles.center}>
        <Text style={styles.centerText}>
          {searching ? t('common.searchNoResult') : t('selectCompany.empty')}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.flex}>
          <Text style={styles.userName} numberOfLines={1}>
            {user?.name || user?.userName}
          </Text>
          {user?.email ? (
            <Text style={styles.userEmail} numberOfLines={1}>
              {user.email}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={onLogout} hitSlop={10} style={styles.logout}>
          <LogOut size={18} color={colors.textOnPrimary} />
          <Text style={styles.logoutText}>{t('common.logout')}</Text>
        </Pressable>
      </View>
      <View style={styles.waveSlot}>
        <WaveHeader height={WAVE_HEIGHT} amplitude={AMPLITUDE} includeSafeArea={false} />
      </View>

      <SafeAreaView style={styles.flex} edges={['bottom']}>
        <View style={styles.head}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{t('selectCompany.title')}</Text>
            <Pressable
              onPress={() => refetch()}
              hitSlop={10}
              accessibilityLabel={t('common.retry')}
            >
              <RefreshCw size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
          {!isLoading && companies.length ? (
            <Text style={styles.subtitle}>
              {t('selectCompany.summary', {
                companies: companies.length,
                units: unitTotal,
              })}
            </Text>
          ) : null}
          <View style={styles.search}>
            <Search size={18} color={colors.textMuted} />
            <TextInput
              value={keyword}
              onChangeText={setKeyword}
              placeholder={t('selectCompany.searchPlaceholder')}
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
          </View>
        </View>

        <FlatList
          data={visible}
          keyExtractor={c => c.taxCode}
          renderItem={renderItem}
          extraData={[expanded, current, pendingId, searching]}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={10}
          windowSize={7}
        />
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
    backgroundColor: colors.primary,
  },
  /** Giữ chỗ cho sóng (WaveHeader đặt tuyệt đối bên trong) */
  waveSlot: { height: WAVE_HEIGHT, marginBottom: -spacing.lg },
  userName: { fontSize: 15, fontWeight: '600', color: colors.textOnPrimary },
  userEmail: { fontSize: 12, color: colors.textOnPrimary, marginTop: 2 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  logoutText: { color: colors.textOnPrimary, fontSize: 14, fontWeight: '600' },
  head: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 0,
  },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  centerText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorText: { color: colors.danger },
  retry: { minWidth: 140 },
});

export default SelectCompanyScreen;
