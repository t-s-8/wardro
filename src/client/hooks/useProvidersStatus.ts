import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useProvidersStatus() {
  return useQuery({
    queryKey: ['providers', 'status'],
    queryFn: api.providersStatus,
    staleTime: 60_000,
    retry: 1,
  });
}
