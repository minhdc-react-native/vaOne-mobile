import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** Storage dùng chung cho các zustand store có persist */
export const zustandStorage = createJSONStorage(() => AsyncStorage);
