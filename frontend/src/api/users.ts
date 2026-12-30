import { apiRequest } from '@/api/client';
import type {
  AddCoffeeRatingPayload,
  Coffee,
  CoffeeRating,
  RankedCoffee,
  UpdateCoffeeRatingPayload,
  UpdatePasswordPayload,
  UpdateUserPayload,
  UserCafeCoffeeRating,
  UserProfile,
} from '@/types/api';

export function getMe(): Promise<UserProfile> {
  return apiRequest<UserProfile>('/users/me');
}

export function updateUser(payload: UpdateUserPayload): Promise<UserProfile> {
  return apiRequest<UserProfile>('/users', {
    method: 'PATCH',
    body: payload,
  });
}

export function updatePassword(
  payload: UpdatePasswordPayload
): Promise<Record<string, never>> {
  return apiRequest<Record<string, never>>('/users/update-password', {
    method: 'PUT',
    body: payload,
  });
}

export function getHighestRankedCoffee(): Promise<Coffee> {
  return apiRequest<Coffee>('/users/coffees/ranks/highest');
}

export function getHighestRatedCafeCoffee(): Promise<UserCafeCoffeeRating> {
  return apiRequest<UserCafeCoffeeRating>('/users/ratings/highest');
}

export function getAllRatings(search?: string): Promise<UserCafeCoffeeRating[]> {
  const query = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<UserCafeCoffeeRating[]>(`/users/ratings${query}`);
}

export function getCafeCoffeeRatings(
  cafeCoffeeId: number
): Promise<UserCafeCoffeeRating> {
  return apiRequest<UserCafeCoffeeRating>(
    `/users/cafe-coffees/${cafeCoffeeId}/ratings`
  );
}

export function addCoffeeRating(
  cafeCoffeeId: number,
  payload: AddCoffeeRatingPayload
): Promise<CoffeeRating> {
  return apiRequest<CoffeeRating>(
    `/users/cafe-coffees/${cafeCoffeeId}/ratings`,
    {
      method: 'POST',
      body: payload,
    }
  );
}

export function updateCoffeeRating(
  ratingId: number,
  payload: UpdateCoffeeRatingPayload
): Promise<CoffeeRating> {
  return apiRequest<CoffeeRating>(`/users/ratings/${ratingId}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function deleteCoffeeRating(ratingId: number): Promise<void> {
  return apiRequest<void>(`/users/ratings/${ratingId}`, {
    method: 'DELETE',
  });
}

export function saveCafeCoffee(cafeCoffeeId: number): Promise<void> {
  return apiRequest<void>(`/users/cafe-coffees/${cafeCoffeeId}/saves`, {
    method: 'POST',
  });
}

export function unsaveCafeCoffee(cafeCoffeeId: number): Promise<void> {
  return apiRequest<void>(`/users/cafe-coffees/${cafeCoffeeId}/saves`, {
    method: 'DELETE',
  });
}

export function getSavedCafeCoffees(search = '') {
  const query = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<import('@/types/api').CafeWithCoffees[]>(
    `/users/cafe-coffees/saves${query}`
  );
}

export function saveCoffee(coffeeId: number): Promise<void> {
  return apiRequest<void>(`/users/coffees/${coffeeId}/saves`, {
    method: 'POST',
  });
}

export function unsaveCoffee(coffeeId: number): Promise<void> {
  return apiRequest<void>(`/users/coffees/${coffeeId}/saves`, {
    method: 'DELETE',
  });
}

export function getSavedCoffees(search = ''): Promise<Coffee[]> {
  const query = search.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<Coffee[]>(`/users/coffees/saves${query}`);
}

export function upsertCoffeeRank(
  coffeeId: number,
  rank: number
): Promise<void> {
  return apiRequest<void>(`/users/coffees/${coffeeId}/rank`, {
    method: 'POST',
    body: { rank },
  });
}

export function removeCoffeeFromRanking(coffeeId: number): Promise<void> {
  return apiRequest<void>(`/users/coffees/${coffeeId}/rank`, {
    method: 'DELETE',
  });
}

export function triggerCoffeeRanking(): Promise<void> {
  return apiRequest<void>('/users/coffees/rank', {
    method: 'POST',
  });
}

export function getRankedCoffees(): Promise<RankedCoffee[]> {
  return apiRequest<RankedCoffee[]>('/users/coffees/rank');
}
