import { router } from 'expo-router';
import React from 'react';

import { UpdatePasswordForm } from '@/components/update-password-form';

export default function ProfileUpdatePasswordScreen() {
  return (
    <UpdatePasswordForm
      title="Change Password"
      subtitle="Enter your current password and choose a new one."
      onSuccess={() => {
        router.back();
      }}
    />
  );
}
