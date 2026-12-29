import { apiRequest } from '@/api/client';
import type { LoginPayload, LoginResponse } from '@/types/api';

export async function loginAppUser(
  payload: LoginPayload
): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
}
