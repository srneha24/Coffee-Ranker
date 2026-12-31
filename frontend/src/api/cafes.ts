import { Platform } from 'react-native';

import { apiRequest } from '@/api/client';
import type {
  AddBranchPayload,
  AddCoffeeToCafePayload,
  Cafe,
  CafeCoffee,
  CafeWithCoffeeSummaries,
  CafeWithMenu,
  Coffee,
  CreateCafePayload,
  CreateCoffeePayload,
  ImageFor,
  TimestampedIdResponse,
  UpdateCoffeeInCafePayload,
  UploadImageResponse,
} from '@/types/api';

export function getCafes(search?: string): Promise<Cafe[]>;
export function getCafes(
  search: string | undefined,
  withCoffees: true
): Promise<CafeWithCoffeeSummaries[]>;
export function getCafes(
  search?: string,
  withCoffees = false
): Promise<Cafe[] | CafeWithCoffeeSummaries[]> {
  const queryParts: string[] = [];
  const trimmedSearch = search?.trim();
  if (trimmedSearch) {
    queryParts.push(`search=${encodeURIComponent(trimmedSearch)}`);
  }
  if (withCoffees) {
    queryParts.push('with_coffees=true');
  }
  const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  return apiRequest<Cafe[] | CafeWithCoffeeSummaries[]>(`/cafes${query}`);
}

export function getCafe(cafeId: number): Promise<Cafe> {
  return apiRequest<Cafe>(`/cafes/${cafeId}`);
}

export function createCafe(payload: CreateCafePayload): Promise<Cafe> {
  return apiRequest<Cafe>('/cafes', {
    method: 'POST',
    body: payload,
  });
}

export function addBranchToCafe(
  cafeId: number,
  payload: AddBranchPayload
): Promise<Cafe> {
  return apiRequest<Cafe>(`/cafes/${cafeId}/branches`, {
    method: 'POST',
    body: payload,
  });
}

export function getCoffeesInCafe(
  cafeId: number,
  search?: string
): Promise<CafeWithMenu> {
  const query = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<CafeWithMenu>(`/cafes/${cafeId}/coffees${query}`);
}

export function getCoffeeInCafe(
  cafeId: number,
  cafeCoffeeId: number
): Promise<CafeCoffee> {
  return apiRequest<CafeCoffee>(`/cafes/${cafeId}/coffees/${cafeCoffeeId}`);
}

export function addCoffeeToCafe(
  cafeId: number,
  payload: AddCoffeeToCafePayload
): Promise<TimestampedIdResponse> {
  return apiRequest<TimestampedIdResponse>(`/cafes/${cafeId}/coffees`, {
    method: 'POST',
    body: payload,
  });
}

export function updateCoffeeInCafe(
  cafeId: number,
  cafeCoffeeId: number,
  payload: UpdateCoffeeInCafePayload
): Promise<TimestampedIdResponse> {
  return apiRequest<TimestampedIdResponse>(
    `/cafes/${cafeId}/coffees/${cafeCoffeeId}`,
    {
      method: 'PATCH',
      body: payload,
    }
  );
}

export function getCoffees(search?: string): Promise<Coffee[]> {
  const query = search?.trim()
    ? `?search=${encodeURIComponent(search.trim())}`
    : '';
  return apiRequest<Coffee[]>(`/cafes/coffees${query}`);
}

export function getCoffee(coffeeId: number): Promise<Coffee> {
  return apiRequest<Coffee>(`/cafes/coffees/${coffeeId}`);
}

export function createCoffee(
  payload: CreateCoffeePayload
): Promise<TimestampedIdResponse> {
  return apiRequest<TimestampedIdResponse>('/cafes/coffees', {
    method: 'POST',
    body: payload,
  });
}

export async function uploadImage(
  uri: string,
  mimeType: string,
  fileName: string,
  imageFor: ImageFor
): Promise<UploadImageResponse> {
  const formData = new FormData();
  const normalizedType = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';

  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    formData.append('file', blob, fileName);
  } else {
    formData.append('file', {
      uri,
      type: normalizedType,
      name: fileName,
    } as unknown as Blob);
  }

  return apiRequest<UploadImageResponse>(
    `/cafes/upload?image_for=${encodeURIComponent(imageFor)}`,
    {
      method: 'POST',
      body: formData,
      isMultipart: true,
    }
  );
}
