import './i18n';
import React from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { RootNavigator } from '@/navigation/RootNavigator';
import { AppAlertHost } from '@/components/common/AppAlertHost';
import { queryClient } from '@/services/queryClient';
import { initQueryCacheReset } from '@/services/queryCacheReset';
import { initPinSessionGuard } from '@/services/pinSessionGuard';
import { appPin } from '@/services/appPin';
import { useAuthStore } from '@/store/authStore';
import { useSecurityStore } from '@/store/securityStore';

// Giống web (main.tsx): đăng xuất / đổi user -> xoá cache dữ liệu của phiên trước
initQueryCacheReset(useAuthStore, queryClient);
// Mã PIN giữ qua đăng xuất; user khác đăng nhập / mã đã bị xóa -> tắt khóa PIN
initPinSessionGuard(
  useAuthStore,
  useSecurityStore.getState,
  appPin.clear,
  appPin.exists,
);

const App: React.FC = () => (
  <GestureHandlerRootView style={styles.root}>
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
        <AppAlertHost />
      </QueryClientProvider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

const styles = StyleSheet.create({ root: { flex: 1 } });

export default App;
