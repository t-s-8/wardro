import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiRequestError, type StorageUsageDto } from '@/lib/api';

const SIGNED_OUT_STATE = {
  user: null,
  profile: null,
  storageUsage: null as StorageUsageDto | null,
};

export function useSession(enabled = true) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await api.me();
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 401) {
          return SIGNED_OUT_STATE;
        }
        throw err;
      }
    },
    enabled,
    staleTime: 30_000,
    retry: false,
  });

  return {
    ...query,
    user: query.data?.user ?? null,
    profile: query.data?.profile ?? null,
    storageUsage: query.data?.storageUsage ?? null,
    isAuthenticated: Boolean(query.data?.user),
    invalidateSession: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  };
}
