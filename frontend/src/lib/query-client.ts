import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const queryKeys = {
  highlights: ['highlights'] as const,
  highestRankedCoffee: ['highlights', 'coffee'] as const,
  highestRatedCafeCoffee: ['highlights', 'cafe-coffee'] as const,
  coffeesRoot: ['coffees'] as const,
  coffees: (search = '') => ['coffees', search.trim()] as const,
  cafesRoot: ['cafes'] as const,
  cafes: (search = '') => ['cafes', search.trim()] as const,
};
