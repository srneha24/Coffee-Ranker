import { Ionicons } from '@expo/vector-icons';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { Slider } from '@expo/ui/community/slider';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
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

import { uploadImage } from '@/api/cafes';
import { ApiError } from '@/api/client';
import { addCoffeeRating, updateCoffeeRating } from '@/api/users';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { TagInput } from '@/components/ui/tag-input';
import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDisplayDate } from '@/utils/date';
import type { UserCoffeeRating } from '@/types/api';

const WebDateInput = TextInput as React.ComponentType<
  React.ComponentProps<typeof TextInput> & { type: 'date' }
>;

const COFFEE_ADDITION_PRESETS = [
  'Extra Shot',
  'Oat Milk',
  'Almond Milk',
  'Soy Milk',
  'White Sugar',
  'Brown Sugar',
];

const RATING_TAG_PRESETS = [
  'Nutty',
  'Sweet',
  'Bitter',
  'Warm',
  'Cozy',
  'Specialty',
  'Custom Order',
  'Regular',
];

interface RatingFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
  cafeCoffeeId: number;
  branches: string[];
  existingRating?: UserCoffeeRating | null;
}

function getTodayIsoDate(): string {
  return formatIsoDate(new Date());
}

function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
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
  const insets = useSafeAreaInsets();
  const [branch, setBranch] = useState(
    existingRating?.branch ?? branches[0] ?? ''
  );
  const [visitDate, setVisitDate] = useState(
    existingRating?.visit_date ?? getTodayIsoDate()
  );
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const [ratingText, setRatingText] = useState(
    existingRating ? String(existingRating.rating) : '4.5'
  );
  const [sleepQuality, setSleepQuality] = useState<number | null>(
    existingRating?.sleep_quality ?? null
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
        await updateCoffeeRating(existingRating.id, {
          ...payload,
          sleep_quality: sleepQuality,
        });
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

        {existingRating ? (
          <View style={styles.section}>
            <View style={styles.sleepQualityHeader}>
              <Text style={[styles.label, { color: colors.text }]}>
                Sleep Quality
              </Text>
              <Text style={[styles.sleepQualityValue, { color: colors.primary }]}>
                {sleepQuality === null ? 'Not set' : `${sleepQuality} / 10`}
              </Text>
            </View>
            <Slider
              accessibilityLabel="Sleep quality"
              accessibilityHint="Choose a value from 1 to 10"
              minimumValue={1}
              maximumValue={10}
              step={1}
              value={sleepQuality ?? 5}
              minimumTrackTintColor={colors.primary}
              onValueChange={(value) => setSleepQuality(Math.round(value))}
            />
            {sleepQuality !== null ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setSleepQuality(null)}
                style={styles.clearSleepQualityButton}>
                <Text style={[styles.clearSleepQualityText, { color: colors.textSecondary }]}>
                  Clear sleep quality
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>Visit Date</Text>
          {Platform.OS === 'web' ? (
            <WebDateInput
              type="date"
              value={visitDate}
              onChangeText={setVisitDate}
              style={[
                styles.dateButton,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Visit date: ${formatDisplayDate(visitDate)}`}
                onPress={() => setIsDatePickerVisible(true)}
                style={[
                  styles.dateButton,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}>
                <Text style={[styles.dateButtonText, { color: colors.text }]}>
                  {formatDisplayDate(visitDate)}
                </Text>
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color={colors.textSecondary}
                />
              </Pressable>
              {isDatePickerVisible ? (
                <DateTimePicker
                  value={parseIsoDate(visitDate)}
                  mode="date"
                  presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
                  accentColor={colors.primary}
                  onValueChange={(_, selectedDate) => {
                    setVisitDate(formatIsoDate(selectedDate));
                    setIsDatePickerVisible(false);
                  }}
                  onDismiss={() => setIsDatePickerVisible(false)}
                />
              ) : null}
            </>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>
            Coffee Additions (Optional)
          </Text>
          <View style={styles.presetChipRow}>
            {COFFEE_ADDITION_PRESETS.map((addition) => {
              const isSelected = additions.includes(addition);
              return (
                <Pressable
                  key={addition}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  onPress={() =>
                    setAdditions((currentAdditions) =>
                      isSelected
                        ? currentAdditions.filter((item) => item !== addition)
                        : [...currentAdditions, addition]
                    )
                  }
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isSelected
                        ? colors.primary
                        : colors.card,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.presetChipText,
                      { color: isSelected ? colors.onPrimary : colors.text },
                    ]}>
                    {addition}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TagInput
            label="Add another (Optional)"
            tags={additions.filter(
              (addition) => !COFFEE_ADDITION_PRESETS.includes(addition)
            )}
            onChangeTags={(customAdditions) =>
              setAdditions([
                ...additions.filter((addition) =>
                  COFFEE_ADDITION_PRESETS.includes(addition)
                ),
                ...customAdditions,
              ])
            }
            placeholder="e.g. Cinnamon"
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>
            Flavour / Vibe (Optional)
          </Text>
          <View style={styles.presetChipRow}>
            {RATING_TAG_PRESETS.map((tag) => {
              const isSelected = tags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  onPress={() =>
                    setTags((currentTags) =>
                      isSelected
                        ? currentTags.filter((item) => item !== tag)
                        : [...currentTags, tag]
                    )
                  }
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isSelected
                        ? colors.primary
                        : colors.card,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.presetChipText,
                      { color: isSelected ? colors.onPrimary : colors.text },
                    ]}>
                    {tag}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TagInput
            label="Add another (Optional)"
            tags={tags.filter((tag) => !RATING_TAG_PRESETS.includes(tag))}
            onChangeTags={(customTags) =>
              setTags([
                ...tags.filter((tag) => RATING_TAG_PRESETS.includes(tag)),
                ...customTags,
              ])
            }
            placeholder="e.g. Citrus"
          />
        </View>

        <BrandInput
          label="Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
          placeholder="Any notes to add..."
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
  presetChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  presetChip: {
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
  },
  presetChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sleepQualityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sleepQualityValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  clearSleepQualityButton: {
    alignSelf: 'flex-end',
    paddingVertical: Spacing.one,
  },
  clearSleepQualityText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dateButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateButtonText: {
    fontSize: 14,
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
