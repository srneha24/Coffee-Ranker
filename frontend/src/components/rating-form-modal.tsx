import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { uploadImage } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { addCoffeeRating, updateCoffeeRating } from '@/api/users';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { TagInput } from '@/components/ui/tag-input';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { UserCoffeeRating } from '@/types/api';

interface RatingFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
  cafeCoffeeId: number;
  branches: string[];
  existingRating?: UserCoffeeRating | null;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RatingFormModal({
  visible,
  onClose,
  onSaved,
  cafeCoffeeId,
  branches,
  existingRating,
}: RatingFormModalProps) {
  const colors = useTheme();
  const [branch, setBranch] = useState(
    existingRating?.branch ?? branches[0] ?? ''
  );
  const [visitDate, setVisitDate] = useState(
    existingRating?.visit_date ?? getTodayIsoDate()
  );
  const [ratingText, setRatingText] = useState(
    existingRating ? String(existingRating.rating) : '4.5'
  );
  const [additions, setAdditions] = useState<string[]>(
    existingRating?.coffee_additions ?? []
  );
  const [tags, setTags] = useState<string[]>(existingRating?.tags ?? []);
  const [notes, setNotes] = useState(existingRating?.notes ?? '');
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
        fileName: asset.fileName ?? 'rating.jpg',
      });
    }
  };

  const handleSave = async () => {
    setErrorMessage(null);
    const parsedRating = Number(ratingText);
    if (Number.isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
      setErrorMessage('Rating must be between 0.0 and 5.0.');
      return;
    }
    if (!branch) {
      setErrorMessage('Please select a branch.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate.trim())) {
      setErrorMessage('Visit date must be in YYYY-MM-DD format.');
      return;
    }

    setIsSubmitting(true);
    try {
      let imageId: string | undefined;
      if (pickedImage) {
        const uploaded = await uploadImage(
          pickedImage.uri,
          pickedImage.mimeType,
          pickedImage.fileName,
          'user_cafe_coffee'
        );
        imageId = uploaded.image_id;
      }

      const payload = {
        branch,
        visit_date: visitDate.trim(),
        rating: Math.round(parsedRating * 10) / 10,
        coffee_additions: additions.length > 0 ? additions : undefined,
        tags: tags.length > 0 ? tags : undefined,
        notes: notes.trim() || undefined,
        image_id: imageId,
      };

      if (existingRating) {
        await updateCoffeeRating(existingRating.id, payload);
      } else {
        await addCoffeeRating(cafeCoffeeId, payload);
      }
      await onSaved();
      onClose();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : 'Unable to save rating.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {existingRating ? 'Update Rating' : 'Rate Cafe Coffee'}
          </Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>Branch</Text>
          <View style={styles.chipRow}>
            {branches.map((item) => {
              const selected = branch === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setBranch(item)}
                  style={[
                    styles.branchChip,
                    {
                      backgroundColor: selected ? colors.primary : colors.card,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text
                    style={{
                      color: selected ? colors.onPrimary : colors.text,
                      fontWeight: '600',
                      fontSize: 13,
                    }}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <BrandInput
          label="Rating (0.0 - 5.0)"
          value={ratingText}
          onChangeText={setRatingText}
          keyboardType="decimal-pad"
          placeholder="4.5"
        />

        <BrandInput
          label="Visit Date (YYYY-MM-DD)"
          value={visitDate}
          onChangeText={setVisitDate}
          placeholder="2026-12-29"
        />

        <TagInput
          label="Coffee Additions (Optional)"
          tags={additions}
          onChangeTags={setAdditions}
          placeholder="e.g. Oat Milk, Extra Shot"
        />

        <TagInput
          label="Flavour / Vibe Tags (Optional)"
          tags={tags}
          onChangeTags={setTags}
          placeholder="e.g. Nutty, Cozy"
        />

        <BrandInput
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
          placeholder="Share your tasting notes..."
          style={styles.notesInput}
        />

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
            <BrandButton
              title="Choose Photo"
              variant="outline"
              onPress={handlePickImage}
            />
          )}
        </View>

        {errorMessage ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>
            {errorMessage}
          </Text>
        ) : null}

        <BrandButton
          title={existingRating ? 'Save Changes' : 'Submit Rating'}
          onPress={handleSave}
          isLoading={isSubmitting}
        />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  section: {
    gap: Spacing.two,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  branchChip: {
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  previewBox: {
    gap: Spacing.two,
  },
  previewImage: {
    width: '100%',
    height: 160,
    borderRadius: Radii.medium,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
