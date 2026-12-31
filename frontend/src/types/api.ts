export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface LoginResponse {
  token: AuthTokens;
  has_updated_password: boolean;
}

export interface RefreshResponse {
  token: AuthTokens;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface UpdatePasswordPayload {
  old_password: string;
  new_password: string;
}

export interface UserProfile {
  id: number;
  name: string;
  username: string;
  coffee_preferences: string[];
  flavour_note_preferences: string[];
  created_at: string;
  updated_at: string;
}

export interface UpdateUserPayload {
  name?: string;
  coffee_preferences?: string[];
  flavour_note_preferences?: string[];
  coffee_preference_ids?: number[];
  remove_coffee_preferences?: string[];
  remove_flavour_note_preferences?: string[];
  remove_coffee_preference_ids?: number[];
}

export type IsMilkBased = 'yes' | 'no' | 'partially';

export interface Coffee {
  id: number;
  name: string;
  description: string;
  is_milk_based: IsMilkBased;
  image_url: string | null;
  rank: number | null;
  average_rating: number | null;
  is_saved: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCoffeePayload {
  name: string;
  description: string;
  is_milk_based: IsMilkBased;
  image_id?: string | null;
}

export interface Cafe {
  id: number;
  name: string;
  branches: string[];
  created_at: string;
  updated_at: string;
}

export type CafeSummary = Pick<
  Cafe,
  'id' | 'name' | 'branches' | 'created_at' | 'updated_at'
>;

export interface CreateCafePayload {
  name: string;
  branch: string;
}

export interface AddBranchPayload {
  branch: string;
}

export interface CafeCoffeePrice {
  size: string;
  value: number;
}

export interface CafeCoffeeSummary {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface CafeWithCoffeeSummaries extends CafeSummary {
  cafe_coffees: CafeCoffeeSummary[];
}

export interface CafeCoffeeMenuItem {
  id: number;
  name: string;
  price: Record<string, number> | null;
  description: string | null;
  average_rating: number | null;
  total_ratings: number | null;
  is_saved: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface CafeWithMenu extends CafeSummary {
  cafe_coffees: CafeCoffeeMenuItem[];
}

export interface CafeCoffeeItem {
  id: number;
  coffee: Pick<Coffee, 'id' | 'name' | 'created_at' | 'updated_at'>;
  name: string;
  price: Record<string, number> | null;
  description: string | null;
  average_rating: number | null;
  total_ratings: number | null;
  is_saved: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface CafeCoffee extends CafeCoffeeItem {
  cafe: CafeSummary;
}

export interface CafeWithCoffees extends Cafe {
  cafe_coffees: CafeCoffeeItem[];
}

export interface AddCoffeeToCafePayload {
  coffee_id: number;
  name?: string;
  price?: CafeCoffeePrice[];
  description?: string;
}

export interface UpdateCoffeeInCafePayload {
  name?: string;
  price?: CafeCoffeePrice[];
  description?: string;
}

export interface UserCoffeeRating {
  id: number;
  branch: string;
  visit_date: string;
  rating: number;
  sleep_quality: number | null;
  coffee_additions: string[] | null;
  notes: string | null;
  tags: string[] | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoffeeRating extends UserCoffeeRating {
  cafe_coffee: CafeCoffee;
}

export interface CafeCoffeeRatingsList {
  user_coffee_ratings: UserCoffeeRating[];
}

export interface CafeNameRef {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface CoffeeNameRef {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface UserCafeCoffeeRatingSummary {
  id: number;
  name: string;
  cafe: CafeNameRef;
  coffee: CoffeeNameRef;
  average_rating: number | null;
  total_ratings: number | null;
  created_at: string;
  updated_at: string;
}

export interface SavedCafeCoffeeSummary {
  id: number;
  name: string;
  average_rating: number | null;
  created_at: string;
  updated_at: string;
}

export interface SavedCafeGroup {
  id: number;
  name: string;
  cafe_coffees: SavedCafeCoffeeSummary[];
  created_at: string;
  updated_at: string;
}

export interface IdResponse {
  id: number;
}

export interface TimestampedIdResponse extends IdResponse {
  created_at: string;
  updated_at: string;
}

export interface AddCoffeeRatingPayload {
  branch: string;
  visit_date: string;
  rating: number;
  coffee_additions?: string[];
  notes?: string;
  image_id?: string;
  tags?: string[];
}

export interface UpdateCoffeeRatingPayload {
  branch?: string;
  visit_date?: string;
  rating?: number;
  sleep_quality?: number | null;
  coffee_additions?: string[];
  notes?: string;
  image_id?: string;
  tags?: string[];
}

export interface CoffeeRankDetail {
  value: number;
  highest_rank: number;
  created_at: string;
  updated_at: string;
}

export interface RankedCoffee {
  id: number;
  name: string;
  average_rating: number | null;
  rank: CoffeeRankDetail;
  created_at: string;
  updated_at: string;
}

export interface HighestRankedCoffee {
  id: number;
  name: string;
  description: string;
  image_url: string | null;
  average_rating: number | null;
  rank: number;
  created_at: string;
  updated_at: string;
}

export type ImageFor = 'coffee' | 'user_cafe_coffee';

export interface UploadImageResponse {
  image_id: string;
}
