import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface BrandInputProps extends TextInputProps {
  label: string;
  errorMessage?: string | null;
}

export function BrandInput({
  label,
  errorMessage,
  secureTextEntry,
  style,
  ...inputProps
}: BrandInputProps) {
  const colors = useTheme();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: colors.card,
            borderColor: errorMessage ? colors.danger : colors.border,
          },
        ]}>
        <TextInput
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={secureTextEntry ? !isPasswordVisible : false}
          style={[styles.input, { color: colors.text }, style]}
          {...inputProps}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setIsPasswordVisible((prev) => !prev)}
            hitSlop={8}
            accessibilityLabel={
              isPasswordVisible ? 'Hide password' : 'Show password'
            }
            style={styles.eyeButton}>
            <Ionicons
              name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
      {errorMessage ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one + 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.two + 4,
    fontSize: 15,
  },
  eyeButton: {
    paddingLeft: Spacing.two,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
