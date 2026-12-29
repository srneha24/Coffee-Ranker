import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Radii, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface TagInputProps {
  label: string;
  tags: string[];
  onChangeTags: (nextTags: string[]) => void;
  placeholder?: string;
}

export function TagInput({
  label,
  tags,
  onChangeTags,
  placeholder = 'Add item...',
}: TagInputProps) {
  const colors = useTheme();
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    const exists = tags.some(
      (tag) => tag.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      onChangeTags([...tags, trimmed]);
    }
    setDraft('');
  };

  const removeTag = (target: string) => {
    onChangeTags(tags.filter((tag) => tag !== target));
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          onSubmitEditing={addTag}
          returnKeyType="done"
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
        />
        <Pressable
          onPress={addTag}
          style={[styles.addButton, { backgroundColor: colors.primary }]}>
          <Ionicons name="add" size={20} color={colors.onPrimary} />
        </Pressable>
      </View>

      {tags.length > 0 ? (
        <View style={styles.chipsRow}>
          {tags.map((tag) => (
            <Pressable
              key={tag}
              onPress={() => removeTag(tag)}
              style={[
                styles.chip,
                {
                  backgroundColor: colors.backgroundElement,
                  borderColor: colors.border,
                },
              ]}>
              <Text style={[styles.chipText, { color: colors.text }]}>
                {tag}
              </Text>
              <Ionicons name="close" size={14} color={colors.textSecondary} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    fontSize: 15,
  },
  addButton: {
    width: 44,
    borderRadius: Radii.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: Spacing.one + 2,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
