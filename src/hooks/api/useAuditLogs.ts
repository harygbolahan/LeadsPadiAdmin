import { useQuery } from '@tanstack/react-query';
import { apiClient, type ApiEnvelope, type ApiListEnvelope } from '@/lib/apiClient';
import type { AuditLog } from '@/types/admin';

export interface AuditLogParams {
  causer_type?: string;
  causer_id?: number;
  subject_type?: string;
  subject_id?: number;
  event?: string;
  from?: string;
  to?: string;
  cursor?: string;
  per_page?: number;
}

export function useAuditLogs(params: AuditLogParams) {
  const search = new URLSearchParams();
  if (params.causer_type && params.causer_id !== undefined) {
    search.set('causer_type', params.causer_type);
    search.set('causer_id', String(params.causer_id));
  }
  if (params.subject_type && params.subject_id !== undefined) {
    search.set('subject_type', params.subject_type);
    search.set('subject_id', String(params.subject_id));
  }
  if (params.event) search.set('event', params.event);
  if (params.from) search.set('from', params.from);
  if (params.to) search.set('to', params.to);
  if (params.cursor) search.set('cursor', params.cursor);
  if (params.per_page) search.set('per_page', String(params.per_page));

  return useQuery({
    queryKey: ['admin-audit-logs', params],
    queryFn: () => apiClient.get<ApiListEnvelope<AuditLog>>(`/audit-logs?${search.toString()}`),
    placeholderData: (prev) => prev,
  });
}

export function useAuditLogEntry(id: number | undefined) {
  return useQuery({
    queryKey: ['admin-audit-log-entry', id],
    queryFn: async () => (await apiClient.get<ApiEnvelope<AuditLog>>(`/audit-logs/${id}`)).data,
    enabled: id !== undefined,
  });
}
