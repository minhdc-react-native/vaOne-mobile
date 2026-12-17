import React, { useCallback, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  selectHasOrgUnit,
  selectIsLoggedIn,
  useAuthStore,
} from '@/store/authStore';
import SplashScreen from '@/screens/splash/SplashScreen';
import LoginScreen from '@/screens/auth/LoginScreen';
import SelectCompanyScreen from '@/screens/auth/SelectCompanyScreen';
import SettingsScreen from '@/screens/settings/SettingsScreen';
import { AppLockGate } from '@/components/security/AppLockGate';
import { MainDrawerNavigator } from './MainDrawerNavigator';
import { useTranslation } from 'react-i18next';
import { colors } from '@/theme';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Luồng giống web vaOnline2026 (RequireAuth -> RequireCompany -> RequireOrgUnit):
 * Splash -> Login -> Chọn đơn vị làm việc (công ty + ĐVCS trên 1 màn) -> Main
 * Màn hình được quyết định bởi state trong authStore, không navigate thủ công.
 */
export const RootNavigator: React.FC = () => {
  const { t } = useTranslation();
  const [booting, setBooting] = useState(true);
  // Ổn định: RootNavigator render lại khi đổi ngôn ngữ (bước 2 của splash)
  const finishBoot = useCallback(() => setBooting(false), []);
  const isLoggedIn = useAuthStore(selectIsLoggedIn);
  const hasOrgUnit = useAuthStore(selectHasOrgUnit);

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          statusBarStyle: 'dark', // chữ tối cho màn hình nền sáng
        }}
      >
        {booting ? (
          // Sóng đỏ ở mép trên (WaveHeader) -> chữ thanh trạng thái màu trắng
          <Stack.Screen name="Splash" options={{ statusBarStyle: 'light' }}>
            {() => <SplashScreen onFinish={finishBoot} />}
          </Stack.Screen>
        ) : !isLoggedIn ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ statusBarStyle: 'light' }}
          />
        ) : !hasOrgUnit ? (
          <Stack.Screen
            name="SelectCompany"
            component={SelectCompanyScreen}
            options={{ gestureEnabled: false, statusBarStyle: 'light' }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Main"
              component={MainDrawerNavigator}
              // Header màu đỏ -> giờ, wifi, pin hiển thị màu trắng
              options={{ statusBarStyle: 'light' }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{
                headerShown: true,
                title: t('settings.title'),
                animation: 'slide_from_right',
                statusBarStyle: 'light',
                headerStyle: { backgroundColor: colors.primary },
                headerTintColor: colors.textOnPrimary,
                headerTitleStyle: { fontWeight: '600' },
                headerBackButtonDisplayMode: 'minimal',
              }}
            />
          </>
        )}
      </Stack.Navigator>
      {/* Màn khóa / che nội dung: phủ lên mọi màn, chỉ sau khi khởi động xong */}
      <AppLockGate ready={!booting} />
    </NavigationContainer>
  );
};
