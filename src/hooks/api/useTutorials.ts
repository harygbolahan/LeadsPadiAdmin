import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope } from '@/lib/apiClient';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/lib/errorMessage';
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] });
      toast.add({ title: 'Tutorial created', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to create tutorial', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useUpdateTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<TutorialPayload> }) =>
      apiClient.patch<ApiEnvelope<Tutorial>>(`/tutorials/${id}`, payload).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] });
      toast.add({ title: 'Tutorial updated', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to update tutorial', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDisableTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<Tutorial>>(`/tutorials/${id}/disable`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] });
      toast.add({ title: 'Tutorial disabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to disable tutorial', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useEnableTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.post<ApiEnvelope<Tutorial>>(`/tutorials/${id}/enable`).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] });
      toast.add({ title: 'Tutorial enabled', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to enable tutorial', description: getErrorMessage(error), type: 'error' });
    },
  });
}

export function useDeleteTutorial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/tutorials/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tutorials'] });
      toast.add({ title: 'Tutorial deleted', type: 'success' });
    },
    onError: (error) => {
      toast.add({ title: 'Failed to delete tutorial', description: getErrorMessage(error), type: 'error' });
    },
  });
}
