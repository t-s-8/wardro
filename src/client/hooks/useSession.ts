import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useSession() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['me'],
    queryFn: api.me,
    staleTime: 30_000,
    retry: false,
  });

  return {
    ...query,
    user: query.data?.user ?? null,
    profile: query.data?.profile ?? null,
    isAuthenticated: Boolean(query.data?.user),
    invalidateSession: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
  };
}
