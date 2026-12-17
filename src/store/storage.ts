import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';
import { sessionVault } from '@/services/secureStore';
import { withSecretField } from './splitStorage';

/** Storage dùng chung cho các zustand store có persist */
export const zustandStorage = createJSONStorage(() => AsyncStorage);

/** authStore: token (access + refresh) nằm trong Keychain / Keystore, không ghi ra AsyncStorage */
export const secureAuthStorage = withSecretField<any>(
  createJSONStorage<any>(() => AsyncStorage)!,
  'token',
  sessionVault,
);
