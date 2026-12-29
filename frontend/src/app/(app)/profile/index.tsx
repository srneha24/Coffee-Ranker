import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ApiError } from '@/api/client';
import { getMe, updateUser } from '@/api/users';
import { BrandButton } from '@/components/ui/brand-button';
import { BrandInput } from '@/components/ui/brand-input';
import { LoadingState } from '@/components/ui/state-views';
import { TagInput } from '@/components/ui/tag-input';
import { Radii, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import type { UpdateUserPayload, UserProfile } from '@/types/api';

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
  const { signOut } = useAuth();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  const openEditModal = () => {
    if (!user) {
      return;
    }
    setEditError(null);
    setDraftName(user.name);
    setDraftCoffeePrefs(user.coffee_preferences);
    setDraftFlavourPrefs(user.flavour_note_preferences);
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
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.primaryDark },
              ]}>
              <Text style={styles.avatarText}>
                {user.name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userMeta}>
              <Text style={[styles.userName, { color: colors.text }]}>
                {user.name}
              </Text>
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

          <View style={styles.actionRow}>
            <BrandButton
              title="Update User Info"
              onPress={openEditModal}
              style={styles.flexButton}
            />
            <BrandButton
              title="Update Password"
              variant="outline"
              onPress={() => router.push('/(app)/profile/update-password')}
              style={styles.flexButton}
            />
          </View>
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
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textSecondary}
            />
          </Pressable>
        ))}
      </View>

      <BrandButton title="Sign Out" variant="danger" onPress={signOut} />

      <Modal
        visible={isEditOpen}
        animationType="slide"
        onRequestClose={() => setIsEditOpen(false)}>
        <ScrollView
          style={{ backgroundColor: colors.background }}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled">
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

          <TagInput
            label="Coffee Preferences"
            tags={draftCoffeePrefs}
            onChangeTags={setDraftCoffeePrefs}
            placeholder="e.g. Mocha, Flat White"
          />

          <TagInput
            label="Flavour Note Preferences"
            tags={draftFlavourPrefs}
            onChangeTags={setDraftFlavourPrefs}
            placeholder="e.g. Nutty, Acidic"
          />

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
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
    gap: Spacing.three,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  userMeta: {
    flex: 1,
    gap: 2,
  },
  userName: {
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
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flexButton: {
    flex: 1,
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
});
