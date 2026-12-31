import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { updateCoffeeInCafe } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CafeCoffee, CafeCoffeePrice } from '@/types/api';

interface UpdateCafeCoffeeModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
  cafeCoffee: CafeCoffee;
}

interface PriceDraft {
  size: string;
  value: string;
}

export function UpdateCafeCoffeeModal({
  visible,
  onClose,
  onSaved,
  cafeCoffee,
}: UpdateCafeCoffeeModalProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(cafeCoffee.name);
  const [description, setDescription] = useState(cafeCoffee.description ?? '');
  const [prices, setPrices] = useState<PriceDraft[]>(() => {
    const entries = cafeCoffee.price ? Object.entries(cafeCoffee.price) : [];
    return entries.length > 0
      ? entries.map(([size, val]) => ({ size, value: String(val) }))
      : [{ size: 'Regular', value: '' }];
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updatePriceRow = (
    index: number,
    field: 'size' | 'value',
    text: string
  ) => {
    setPrices((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: text } : row))
    );
  };

  const handleSave = async () => {
    setErrorMessage(null);
    const parsedPrices: CafeCoffeePrice[] = [];
    for (const row of prices) {
      const size = row.size.trim();
      const val = row.value.trim();
      if (!size && !val) {
        continue;
      }
      const num = Number(val);
      if (!size || Number.isNaN(num) || num <= 0) {
        setErrorMessage('Each price row needs a size and positive value.');
        return;
      }
      parsedPrices.push({ size, value: num });
    }

    setIsSubmitting(true);
    try {
      await updateCoffeeInCafe(cafeCoffee.cafe.id, cafeCoffee.id, {
        name: name.trim() || undefined,
        description: description.trim() || undefined,
        price: parsedPrices.length > 0 ? parsedPrices : undefined,
      });
      await onSaved();
      onClose();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Unable to update cafe coffee.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.modalContainer,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          },
        ]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}>
          <ScrollView
            style={{ backgroundColor: colors.background }}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            Update {cafeCoffee.name}
          </Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>

        <BrandInput
          label="Coffee Name"
          value={name}
          onChangeText={setName}
          placeholder="Coffee name at this cafe"
        />

        <BrandInput
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          placeholder="Cafe-specific preparation or notes"
        />

        <View style={styles.section}>
          <View style={styles.priceHeader}>
            <Text style={[styles.label, { color: colors.text }]}>Prices</Text>
            <Pressable
              onPress={() =>
                setPrices((prev) => [...prev, { size: '', value: '' }])
              }>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>
                + Add Size
              </Text>
            </Pressable>
          </View>

          {prices.map((row, index) => (
            <View key={index} style={styles.priceRow}>
              <TextInput
                value={row.size}
                onChangeText={(text) => updatePriceRow(index, 'size', text)}
                placeholder="Size"
                placeholderTextColor={colors.textSecondary}
                style={[
                  styles.priceInput,
                  {
                    backgroundColor: colors.card,
                    color: colors.text,
                    borderColor: colors.border,
                  },
                ]}
              />
              <TextInput
                value={row.value}
                onChangeText={(text) => updatePriceRow(index, 'value', text)}
                placeholder="Price"
                placeholderTextColor={colors.textSecondary}
                keyboardType="decimal-pad"
                style={[
                  styles.priceInput,
                  {
                    backgroundColor: colors.card,
                    color: colors.text,
                    borderColor: colors.border,
                  },
                ]}
              />
              {prices.length > 1 ? (
                <Pressable
                  onPress={() =>
                    setPrices((prev) => prev.filter((_, idx) => idx !== index))
                  }>
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>

        {errorMessage ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>
            {errorMessage}
          </Text>
        ) : null}

        <BrandButton
          title="Save Changes"
          onPress={handleSave}
          isLoading={isSubmitting}
        />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
  },
  section: {
    gap: Spacing.two,
  },
  priceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  priceInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 14,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
