import apiClient from './client';
import { USE_WEBSITE_API } from '@/lib/localMode';

export interface PlanLimitSummary {
  enforced: boolean;
  bypassed: boolean;
  plan: {
    id: string | null;
    name: string;
    source: 'subscription' | 'default';
  };
  usage: {
    sites: number;
    storageBytes: number;
    storageMb: string;
    aiGenerations?: number;
  };
  limits: {
    maxSites: number | null;
    maxPagesPerSite: number | null;
    maxStorageBytes: number | null;
    maxAiGenerationsPerMonth?: number | null;
  };
}

const DEFAULT_LOCAL_SUMMARY: PlanLimitSummary = {
  enforced: false,
  bypassed: false,
  plan: { id: null, name: 'Free', source: 'default' },
  usage: { sites: 0, storageBytes: 0, storageMb: '0.00 MB', aiGenerations: 0 },
  limits: { maxSites: 1, maxPagesPerSite: 5, maxStorageBytes: 50 * 1024 * 1024, maxAiGenerationsPerMonth: 3 },
};

const planLimitsApi = {
  async getMyPlanLimits(): Promise<PlanLimitSummary> {
    if (!USE_WEBSITE_API) return DEFAULT_LOCAL_SUMMARY;
    const response = await apiClient.get('/plan-limits/me');
    const data = response.data?.data ?? response.data;
    return data as PlanLimitSummary;
  },
};

export default planLimitsApi;
