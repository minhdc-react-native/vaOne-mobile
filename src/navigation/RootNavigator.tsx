import React, { useState } from 'react';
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
import SelectOrgUnitScreen from '@/screens/auth/SelectOrgUnitScreen';
import { MainDrawerNavigator } from './MainDrawerNavigator';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Luồng giống web vaOnline2026 (RequireAuth -> RequireCompany -> RequireOrgUnit):
 * Splash -> Login -> Chọn công ty -> Chọn đơn vị cơ sở -> Main
 * Màn hình được quyết định bởi state trong authStore, không navigate thủ công.
 */
export const RootNavigator: React.FC = () => {
  const [booting, setBooting] = useState(true);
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
          <Stack.Screen name="Splash">
            {() => <SplashScreen onFinish={() => setBooting(false)} />}
          </Stack.Screen>
        ) : !isLoggedIn ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : !hasOrgUnit ? (
          <Stack.Group screenOptions={{ animation: 'slide_from_right' }}>
            <Stack.Screen
              name="SelectCompany"
              component={SelectCompanyScreen}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen
              name="SelectOrgUnit"
              component={SelectOrgUnitScreen}
            />
          </Stack.Group>
        ) : (
          <Stack.Screen
            name="Main"
            component={MainDrawerNavigator}
            // Header màu đỏ -> giờ, wifi, pin hiển thị màu trắng
            options={{ statusBarStyle: 'light' }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
