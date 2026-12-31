import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { createCoffee, uploadImage } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { queryClient, queryKeys } from '@/lib/query-client';
import type { IsMilkBased } from '@/types/api';

const MILK_OPTIONS: { value: IsMilkBased; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'partially', label: 'Partially' },
];

export default function CreateCoffeeScreen() {
  const colors = useTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isMilkBased, setIsMilkBased] = useState<IsMilkBased>('no');
  const [pickedImage, setPickedImage] = useState<{
    uri: string;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPickedImage({
        uri: asset.uri,
        mimeType: asset.mimeType ?? 'image/jpeg',
        fileName: asset.fileName ?? 'coffee.jpg',
      });
    }
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!name.trim() || !description.trim()) {
      setErrorMessage('Name and description are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      let imageId: string | undefined;
      if (pickedImage) {
        const upload = await uploadImage(
          pickedImage.uri,
          pickedImage.mimeType,
          pickedImage.fileName,
          'coffee'
        );
        imageId = upload.image_id;
      }

      const created = await createCoffee({
        name: name.trim(),
        description: description.trim(),
        is_milk_based: isMilkBased,
        image_id: imageId,
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.coffeesRoot });
      router.replace(`/(app)/coffee/${created.id}`);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Failed to create coffee.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.flex}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
      <BrandInput
        label="Coffee Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Flat White"
      />

      <BrandInput
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="Describe flavour, preparation, or origin"
        multiline
        numberOfLines={3}
        style={styles.multiline}
      />

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Milk-Based</Text>
        <View style={styles.optionRow}>
          {MILK_OPTIONS.map((option) => {
            const selected = isMilkBased === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setIsMilkBased(option.value)}
                style={[
                  styles.optionPill,
                  {
                    backgroundColor: selected ? colors.primary : colors.card,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.optionText,
                    { color: selected ? colors.onPrimary : colors.text },
                  ]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>
          Photo (Optional)
        </Text>
        {pickedImage ? (
          <View style={styles.previewBox}>
            <Image
              source={{ uri: pickedImage.uri }}
              style={styles.previewImage}
              contentFit="cover"
            />
            <BrandButton
              title="Remove Photo"
              variant="outline"
              onPress={() => setPickedImage(null)}
            />
          </View>
        ) : (
          <Pressable
            onPress={handlePickImage}
            style={[
              styles.uploadBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <Ionicons name="image-outline" size={28} color={colors.primary} />
            <Text style={[styles.uploadText, { color: colors.textSecondary }]}>
              Choose JPEG or PNG image
            </Text>
          </Pressable>
        )}
      </View>

      {errorMessage ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>
          {errorMessage}
        </Text>
      ) : null}

      <BrandButton
        title="Create Coffee"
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
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  section: {
    gap: Spacing.two,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  optionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  optionPill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingVertical: Spacing.two + 2,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  uploadBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radii.medium,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.one,
  },
  uploadText: {
    fontSize: 14,
  },
  previewBox: {
    gap: Spacing.two,
  },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: Radii.medium,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
