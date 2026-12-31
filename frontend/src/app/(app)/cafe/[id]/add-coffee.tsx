import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { addCoffeeToCafe, getCoffees } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { LoadingState } from '@/components/ui/state-views';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { CafeCoffeePrice, Coffee } from '@/types/api';

interface PriceDraft {
  size: string;
  value: string;
}

export default function AddCoffeeToCafeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cafeId = Number(id);
  const colors = useTheme();

  const [coffees, setCoffees] = useState<Coffee[]>([]);
  const [selectedCoffeeId, setSelectedCoffeeId] = useState<number | null>(null);
  const [isCoffeeDropdownOpen, setIsCoffeeDropdownOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [description, setDescription] = useState('');
  const [prices, setPrices] = useState<PriceDraft[]>([
    { size: 'Regular', value: '' },
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const list = await getCoffees();
        setCoffees(list);
        if (list.length > 0) {
          setSelectedCoffeeId(list[0].id);
        }
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const updatePriceRow = (
    index: number,
    field: 'size' | 'value',
    text: string
  ) => {
    setPrices((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: text } : row))
    );
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!selectedCoffeeId) {
      setErrorMessage('Please select a coffee.');
      return;
    }

    const parsedPrices: CafeCoffeePrice[] = [];
    for (const row of prices) {
      const size = row.size.trim();
      const val = row.value.trim();
      if (!size && !val) {
        continue;
      }
      const num = Number(val);
      if (!size || Number.isNaN(num) || num <= 0) {
        setErrorMessage('Each price row needs a valid size and positive value.');
        return;
      }
      parsedPrices.push({ size, value: num });
    }

    setIsSubmitting(true);
    try {
      const created = await addCoffeeToCafe(cafeId, {
        coffee_id: selectedCoffeeId,
        name: customName.trim() || undefined,
        description: description.trim() || undefined,
        price: parsedPrices.length > 0 ? parsedPrices : undefined,
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.cafesRoot });
      router.replace(`/(app)/cafe/${cafeId}/coffee/${created.id}`);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Failed to add coffee to cafe.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading coffee catalog..." />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.flex}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>
          Select Coffee
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Select a coffee"
          accessibilityState={{ expanded: isCoffeeDropdownOpen }}
          onPress={() => setIsCoffeeDropdownOpen((isOpen) => !isOpen)}
          style={[
            styles.coffeeDropdownButton,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <Text style={[styles.coffeeDropdownText, { color: colors.text }]}>
            {coffees.find((coffee) => coffee.id === selectedCoffeeId)?.name ??
              'Choose a coffee'}
          </Text>
          <Ionicons
            name={isCoffeeDropdownOpen ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
        {isCoffeeDropdownOpen ? (
          <ScrollView
            style={[
              styles.coffeeDropdownList,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled">
            {coffees.map((coffee) => {
              const isSelected = selectedCoffeeId === coffee.id;
              return (
                <Pressable
                  key={coffee.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    setSelectedCoffeeId(coffee.id);
                    setIsCoffeeDropdownOpen(false);
                  }}
                  style={[
                    styles.coffeeDropdownOption,
                    { borderBottomColor: colors.border },
                  ]}>
                  <Text
                    style={[
                      styles.coffeeDropdownText,
                      {
                        color: isSelected ? colors.primary : colors.text,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}>
                    {coffee.name}
                  </Text>
                  {isSelected ? (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={colors.primary}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <BrandInput
        label="Custom Menu Name (Optional)"
        value={customName}
        onChangeText={setCustomName}
        placeholder="Leave blank to use default coffee name"
      />

      <BrandInput
        label="Cafe-Specific Description (Optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. Served with house oat milk"
        multiline
      />

      <View style={styles.section}>
        <View style={styles.priceHeader}>
          <Text style={[styles.label, { color: colors.text }]}>
            Prices (Optional)
          </Text>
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
              placeholder="Size (e.g. Regular)"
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
                }
                style={styles.removePriceBtn}>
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
        title="Add Coffee to Cafe"
        onPress={handleSubmit}
        isLoading={isSubmitting}
      />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  section: {
    gap: Spacing.two,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  coffeeDropdownButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coffeeDropdownText: {
    fontSize: 14,
  },
  coffeeDropdownList: {
    maxHeight: 240,
    borderWidth: 1,
    borderRadius: Radii.medium,
    overflow: 'hidden',
  },
  coffeeDropdownOption: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  priceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  removePriceBtn: {
    padding: Spacing.one,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
