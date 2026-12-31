import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { getCoffees } from '@/api/cafes';
import { getMe, updateUser } from '@/api/users';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { LoadingState } from '@/components/ui/state-views';
import { TagInput } from '@/components/ui/tag-input';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useThemePreference } from '@/context/theme-preference-context';
import { useTheme } from '@/hooks/use-theme';
import type { Coffee, UpdateUserPayload, UserProfile } from '@/types/api';
import type { ThemePreference } from '@/utils/storage';

const FLAVOUR_NOTE_PRESETS = [
  'nutty',
  'acidic',
  'chocolate',
  'bitter',
  'sweet',
  'floral',
  'citrus',
  'caramel',
  'earthy',
  'spicy',
  'light roast',
  'medium roast',
  'dark roast',
];

const formatFlavourPreset = (preset: string) =>
  preset.replace(/\b\w/g, (character) => character.toUpperCase());

const PROFILE_LINKS = [
  {
    label: 'Rated Cafe Coffees',
    icon: 'star-outline' as const,
    route: '/(app)/profile/rated' as const,
  },
  {
    label: 'Ranked Coffees',
    icon: 'trophy-outline' as const,
    route: '/(app)/profile/ranked' as const,
  },
  {
    label: 'Saved Cafe Coffees',
    icon: 'bookmark-outline' as const,
    route: '/(app)/profile/saved-cafe-coffees' as const,
  },
  {
    label: 'Saved Coffees',
    icon: 'heart-outline' as const,
    route: '/(app)/profile/saved-coffees' as const,
  },
];

export default function ProfileScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const { preference: themePreference, setPreference: setThemePreference } =
    useThemePreference();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [coffees, setCoffees] = useState<Coffee[]>([]);
  const [hasLoadedCoffees, setHasLoadedCoffees] = useState(false);
  const coffeeRequestRef = useRef<Promise<void> | null>(null);
  const [isCoffeeDropdownOpen, setIsCoffeeDropdownOpen] = useState(false);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftCoffeePrefs, setDraftCoffeePrefs] = useState<string[]>([]);
  const [draftFlavourPrefs, setDraftFlavourPrefs] = useState<string[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadProfile = useCallback(async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const profile = await getMe();
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile(false);
    }, [loadProfile])
  );

  const loadCoffeeOptions = useCallback(() => {
    if (hasLoadedCoffees || coffeeRequestRef.current) {
      return;
    }

    coffeeRequestRef.current = getCoffees()
      .then((availableCoffees) => {
        setCoffees(availableCoffees);
        setHasLoadedCoffees(true);
      })
      .catch(() => {
        setCoffees([]);
      })
      .finally(() => {
        coffeeRequestRef.current = null;
      });
  }, [hasLoadedCoffees]);

  const openEditModal = () => {
    if (!user) {
      return;
    }
    setEditError(null);
    setDraftName(user.name);
    setDraftCoffeePrefs(user.coffee_preferences);
    setDraftFlavourPrefs(user.flavour_note_preferences);
    loadCoffeeOptions();
    setIsEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!user) {
      return;
    }
    setEditError(null);
    if (!draftName.trim()) {
      setEditError('Name cannot be empty.');
      return;
    }

    const removedCoffee = user.coffee_preferences.filter(
      (item) => !draftCoffeePrefs.includes(item)
    );
    const removedFlavour = user.flavour_note_preferences.filter(
      (item) => !draftFlavourPrefs.includes(item)
    );

    const payload: UpdateUserPayload = {
      name: draftName.trim(),
      coffee_preferences: draftCoffeePrefs,
      flavour_note_preferences: draftFlavourPrefs,
      remove_coffee_preferences:
        removedCoffee.length > 0 ? removedCoffee : undefined,
      remove_flavour_note_preferences:
        removedFlavour.length > 0 ? removedFlavour : undefined,
    };

    setIsSaving(true);
    try {
      const updated = await updateUser(payload);
      setUser(updated);
      setIsEditOpen(false);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Failed to update user info.';
      setEditError(message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading profile..." />;
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => loadProfile(true)}
          tintColor={colors.primary}
        />
      }>
      {user ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <View style={styles.userHeader}>
            <View style={styles.userMeta}>
              <View style={styles.nameRow}>
                <Text style={[styles.userName, { color: colors.text }]}>
                  {user.name}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit user info"
                  onPress={openEditModal}
                  hitSlop={10}
                  style={styles.editButton}>
                  <Ionicons name="create-outline" size={21} color={colors.primary} />
                </Pressable>
              </View>
              <Text
                style={[styles.userHandle, { color: colors.textSecondary }]}>
                @{user.username}
              </Text>
            </View>
          </View>

          <View style={styles.prefSection}>
            <Text style={[styles.prefLabel, { color: colors.textSecondary }]}>
              Coffee Preferences
            </Text>
            <View style={styles.chipRow}>
              {user.coffee_preferences.length > 0 ? (
                user.coffee_preferences.map((pref) => (
                  <View
                    key={pref}
                    style={[
                      styles.chip,
                      { backgroundColor: colors.backgroundElement },
                    ]}>
                    <Text style={{ color: colors.text, fontSize: 13 }}>
                      {pref}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  None set
                </Text>
              )}
            </View>
          </View>

          <View style={styles.prefSection}>
            <Text style={[styles.prefLabel, { color: colors.textSecondary }]}>
              Flavour Note Preferences
            </Text>
            <View style={styles.chipRow}>
              {user.flavour_note_preferences.length > 0 ? (
                user.flavour_note_preferences.map((pref) => (
                  <View
                    key={pref}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: colors.backgroundElement,
                        borderWidth: 1,
                        borderColor: colors.border,
                      },
                    ]}>
                    <Text style={{ color: colors.text, fontSize: 13 }}>
                      {pref}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                  None set
                </Text>
              )}
            </View>
          </View>

          <BrandButton
            title="Update Password"
            variant="outline"
            onPress={() => router.push('/(app)/profile/update-password')}
            style={styles.passwordButton}
          />
        </View>
      ) : null}

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}>
        {PROFILE_LINKS.map((item, idx) => (
          <Pressable
            key={item.route}
            onPress={() => router.push(item.route)}
            style={({ pressed }) => [
              styles.linkRow,
              idx < PROFILE_LINKS.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              },
              { opacity: pressed ? 0.7 : 1 },
            ]}>
            <Ionicons name={item.icon} size={20} color={colors.primary} />
            <Text style={[styles.linkLabel, { color: colors.text }]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.themeSection}>
        <Text style={[styles.themeLabel, { color: colors.text }]}>Theme</Text>
        <View style={styles.themeOptions}>
          {(['system', 'light', 'dark'] as ThemePreference[]).map((option) => {
            const isSelected = themePreference === option;
            const label = option[0].toUpperCase() + option.slice(1);
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setThemePreference(option)}
                style={[
                  styles.themeOption,
                  {
                    backgroundColor: isSelected
                      ? colors.primary
                      : colors.card,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}>
                <Text
                  style={{
                    color: isSelected ? colors.onPrimary : colors.text,
                    fontWeight: isSelected ? '700' : '500',
                  }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <BrandButton title="Sign Out" variant="danger" onPress={signOut} />

      <Modal
        visible={isEditOpen}
        animationType="slide"
        onRequestClose={() => setIsEditOpen(false)}>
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
              contentContainerStyle={styles.modalContent}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Update User Info
            </Text>
            <Pressable onPress={() => setIsEditOpen(false)} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>

          <BrandInput
            label="Name"
            value={draftName}
            onChangeText={setDraftName}
            placeholder="Your display name"
          />

          <View style={styles.preferenceSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Coffee Preferences</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle coffee preference list"
              accessibilityState={{ expanded: isCoffeeDropdownOpen }}
              onPress={() => setIsCoffeeDropdownOpen((isOpen) => !isOpen)}
              style={[styles.dropdownButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={{ color: colors.text }}>
                {draftCoffeePrefs.length > 0
                  ? `${draftCoffeePrefs.length} selected`
                  : 'Choose coffees'}
              </Text>
              <Ionicons
                name={isCoffeeDropdownOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
            {isCoffeeDropdownOpen ? (
              <ScrollView
                style={[styles.dropdownList, { backgroundColor: colors.card, borderColor: colors.border }]}
                nestedScrollEnabled>
                {coffees.map((coffee) => {
                  const isSelected = draftCoffeePrefs.includes(coffee.name);
                  return (
                    <Pressable
                      key={coffee.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      onPress={() =>
                        setDraftCoffeePrefs((current) =>
                          isSelected
                            ? current.filter((name) => name !== coffee.name)
                            : [...current, coffee.name]
                        )
                      }
                      style={[styles.dropdownOption, { borderBottomColor: colors.border }]}>
                      <Text style={{ color: isSelected ? colors.primary : colors.text }}>
                        {coffee.name}
                      </Text>
                      {isSelected ? (
                        <Ionicons name="checkmark" size={18} color={colors.primary} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
            {draftCoffeePrefs.length > 0 ? (
              <View style={styles.selectedChips}>
                {draftCoffeePrefs.map((name) => (
                  <Text key={name} style={[styles.selectedChip, { color: colors.text, backgroundColor: colors.backgroundElement }]}>
                    {name}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.preferenceSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Flavour Note Preferences</Text>
            <View style={styles.presetChips}>
              {FLAVOUR_NOTE_PRESETS.map((preset) => {
                const isSelected = draftFlavourPrefs.some(
                  (flavour) => flavour.toLowerCase() === preset
                );
                return (
                  <Pressable
                    key={preset}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() =>
                      setDraftFlavourPrefs((current) =>
                        isSelected
                          ? current.filter((flavour) => flavour.toLowerCase() !== preset)
                          : [...current, preset]
                      )
                    }
                    style={[styles.presetChip, { backgroundColor: isSelected ? colors.primary : colors.backgroundElement, borderColor: isSelected ? colors.primary : colors.border }]}>
                    <Text style={{ color: isSelected ? colors.onPrimary : colors.text }}>
                      {formatFlavourPreset(preset)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TagInput
              label="Add another flavour note"
              tags={draftFlavourPrefs.filter(
                (flavour) => !FLAVOUR_NOTE_PRESETS.includes(flavour.toLowerCase())
              )}
              onChangeTags={(customFlavours) =>
                setDraftFlavourPrefs((current) => [
                  ...current.filter((flavour) => FLAVOUR_NOTE_PRESETS.includes(flavour.toLowerCase())),
                  ...customFlavours,
                ])
              }
              placeholder="Add a flavour note"
            />
          </View>

          {editError ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {editError}
            </Text>
          ) : null}

          <BrandButton
            title="Save Changes"
            onPress={handleSaveProfile}
            isLoading={isSaving}
          />
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </ScrollView>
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
  card: {
    borderWidth: 1,
    borderRadius: Radii.large,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userMeta: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  editButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.one,
  },
  userName: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
  },
  userHandle: {
    fontSize: 14,
  },
  prefSection: {
    gap: Spacing.one + 2,
  },
  prefLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
  },
  chip: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
  },
  passwordButton: {
    alignSelf: 'flex-start',
    minHeight: 36,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two + 4,
    gap: Spacing.three,
  },
  linkLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  modalContent: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  preferenceSection: {
    gap: Spacing.two,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  dropdownButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownList: {
    maxHeight: 240,
    borderWidth: 1,
    borderRadius: Radii.medium,
    overflow: 'hidden',
  },
  dropdownOption: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  selectedChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one + 2,
  },
  selectedChip: {
    overflow: 'hidden',
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
    fontSize: 13,
  },
  presetChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  presetChip: {
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: Spacing.one + 2,
  },
  themeSection: {
    gap: Spacing.two,
  },
  themeLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  themeOptions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  themeOption: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
