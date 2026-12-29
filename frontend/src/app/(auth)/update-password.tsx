import { router } from 'expo-router';
import React from 'react';

import { UpdatePasswordForm } from '@/components/update-password-form';
import { useAuth } from '@/context/auth-context';

export default function InitialUpdatePasswordScreen() {
  const { markPasswordUpdated } = useAuth();

  return (
    <UpdatePasswordForm
      title="Update Your Password"
      subtitle="Please set a new personal password before continuing to the app."
      onSuccess={async () => {
        await markPasswordUpdated();
        router.replace('/(app)/(tabs)');
      }}
    />
  );
}
