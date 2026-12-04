import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Construction, IconType } from '@/theme/icons';
import { colors, spacing } from '@/theme';

interface Props {
  title: string;
  description?: string;
  icon?: IconType;
}

export const EmptyState: React.FC<Props> = ({
  title,
  description,
  icon: Icon = Construction,
}) => (
  <View style={styles.container}>
    <View style={styles.iconWrap}>
      <Icon size={40} color={colors.primary} />
    </View>
    <Text style={styles.title}>{title}</Text>
    {description ? <Text style={styles.desc}>{description}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  iconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  desc: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
