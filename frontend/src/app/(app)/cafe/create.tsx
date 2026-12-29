import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { createCafe } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function CreateCafeScreen() {
  const colors = useTheme();
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!name.trim() || !branch.trim()) {
      setErrorMessage('Cafe name and initial branch are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createCafe({
        name: name.trim(),
        branch: branch.trim(),
      });
      router.replace(`/(app)/cafe/${created.id}`);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Failed to create cafe.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <BrandInput
        label="Cafe Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. North End"
      />

      <BrandInput
        label="Initial Branch"
        value={branch}
        onChangeText={setBranch}
        placeholder="e.g. Gulshan-2"
      />

      {errorMessage ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>
          {errorMessage}
        </Text>
      ) : null}

      <BrandButton
        title="Create Cafe"
        onPress={handleSubmit}
        isLoading={isSubmitting}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
