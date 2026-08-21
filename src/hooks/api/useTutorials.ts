import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import type { Tutorial } from '@/types/admin';

export function useTutorials() {
  return useQuery({
    queryKey: ['admin-tutorials'],
    queryFn: async () => (await apiClient.get<ApiEnvelope<Tutorial[]>>('/tutorials')).data,
  });
}

export interface TutorialPayload {
  title: string;
  slug?: string | null;
  content_type: 'video' | 'image' | 'text';
  media_url?: string | null;
  body?: string | null;
  sort_order?: number;
  is_enabled?: boolean;
}

export function useCreateTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: TutorialPayload) =>
      apiClient.post<ApiEnvelope<Tutorial>>('/tutorials', payload).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] }),
  });
}

export function useUpdateTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TutorialPayload> }) =>
      apiClient.patch<ApiEnvelope<Tutorial>>(`/tutorials/${id}`, payload).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] }),
  });
}

export function useDisableTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<Tutorial>>(`/tutorials/${id}/disable`).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] }),
  });
}

export function useEnableTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<Tutorial>>(`/tutorials/${id}/enable`).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] }),
  });
}

export function useDeleteTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/tutorials/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] }),
  });
}
