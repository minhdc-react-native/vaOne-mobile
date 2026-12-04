import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/i18n';
import { useSettingsStore } from '@/store/settingsStore';
import { colors, radius, spacing } from '@/theme';

const OPTIONS: { code: AppLanguage; label: string }[] = [
  { code: 'vi', label: 'VI' },
  { code: 'en', label: 'EN' },
];

/** Nút chuyển ngôn ngữ Việt / Anh */
export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();
  const setLanguage = useSettingsStore(s => s.setLanguage);

  return (
    <View style={styles.wrap}>
      {OPTIONS.map(opt => {
        const active = i18n.language === opt.code;
        return (
          <Pressable
            key={opt.code}
            onPress={() => setLanguage(opt.code)}
            style={[styles.item, active && styles.itemActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    padding: 3,
  },
  item: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  itemActive: { backgroundColor: colors.primary },
  text: { fontSize: 13, fontWeight: '600', color: colors.primary },
  textActive: { color: colors.textOnPrimary },
});
