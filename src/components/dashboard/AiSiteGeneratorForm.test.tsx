/**
 * @vitest-environment happy-dom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AiSiteGeneratorForm } from './AiSiteGeneratorForm';
import useBuilderStore from '@/store/useBuilderStore';

const getMyPlanLimitsMock = vi.fn();
const aiGenerateWebsiteMock = vi.fn();

vi.mock('@/lib/localMode', () => ({
  USE_WEBSITE_API: true,
  IS_LOCAL_MODE: false,
}));

vi.mock('@/api/planLimits', () => ({
  default: {
    getMyPlanLimits: (...args: unknown[]) => getMyPlanLimitsMock(...args),
  },
}));

vi.mock('@/api/website', () => ({
  default: {
    aiGenerateWebsite: (...args: unknown[]) => aiGenerateWebsiteMock(...args),
  },
}));

function makePlanSummary(overrides?: {
  enforced?: boolean;
  bypassed?: boolean;
  planName?: string;
  sites?: number;
  aiGenerations?: number;
  maxSites?: number | null;
  maxAi?: number | null;
}) {
  return {
    enforced: overrides?.enforced ?? true,
    bypassed: overrides?.bypassed ?? false,
    plan: {
      id: 'plan-starter',
      name: overrides?.planName ?? 'Starter',
      source: 'subscription' as const,
    },
    usage: {
      sites: overrides?.sites ?? 1,
      storageBytes: 0,
      storageMb: '0.0',
      aiGenerations: overrides?.aiGenerations ?? 2,
    },
    limits: {
      maxSites: overrides?.maxSites !== undefined ? overrides.maxSites : 5,
      maxPagesPerSite: 10,
      maxStorageBytes: 100 * 1024 * 1024,
      maxAiGenerationsPerMonth: overrides?.maxAi !== undefined ? overrides.maxAi : 15,
    },
  };
}

const SAMPLE_TEMPLATES = [
  { id: 'blank', name: 'Blank Canvas', category: 'Minimal' },
  { id: 'business', name: 'Business Pro', category: 'Business' },
  { id: 'saas', name: 'SaaS Launch', category: 'SaaS' },
];

describe('AiSiteGeneratorForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMyPlanLimitsMock.mockResolvedValue(makePlanSummary());
  });

  afterEach(() => {
    cleanup();
  });

  it('validates business name, description length, and contact email before calling onSubmit', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AiSiteGeneratorForm templates={SAMPLE_TEMPLATES} onSubmit={onSubmit} />);

    await waitFor(() => {
      expect(screen.getByText('Starter plan')).toBeInTheDocument();
    });

    const submitButton = screen.getByRole('button', { name: /Generate Filled Template/i });

    // Empty name
    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a business or site name.');
    expect(onSubmit).not.toHaveBeenCalled();

    // Trailing punctuation in name
    fireEvent.change(screen.getByLabelText(/Business \/ Site Name/i), {
      target: { value: 'Northstar,' },
    });
    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter at least 2 letters or numbers with no trailing punctuation.',
    );

    // Valid name, too-short description
    fireEvent.change(screen.getByLabelText(/Business \/ Site Name/i), {
      target: { value: 'Northstar Electrical' },
    });
    fireEvent.change(screen.getByLabelText(/What Does Your Site Offer/i), {
      target: { value: 'Short' },
    });
    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Describe what your site offers in at least 10 characters.',
    );

    // Valid description, invalid email
    fireEvent.change(screen.getByLabelText(/What Does Your Site Offer/i), {
      target: { value: 'Residential wiring, panel upgrades, and emergency repairs.' },
    });
    fireEvent.change(screen.getByLabelText(/Contact Email/i), {
      target: { value: 'bad-email' },
    });
    fireEvent.click(submitButton);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a valid contact email address or leave it blank.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('displays plan quota usage and blocks submission when monthly AI credits or site limits are exhausted', async () => {
    getMyPlanLimitsMock.mockResolvedValueOnce(
      makePlanSummary({ planName: 'Free', sites: 1, maxSites: 3, aiGenerations: 3, maxAi: 3 }),
    );
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AiSiteGeneratorForm templates={SAMPLE_TEMPLATES} onSubmit={onSubmit} />);

    expect(await screen.findByText('Free plan')).toBeInTheDocument();
    expect(screen.getByText(/Sites: 1\/3 · AI credits: 3\/3 this month/i)).toBeInTheDocument();
    expect(
      screen.getByText(/You have used all 3 monthly AI site generations for the Free plan/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Generate Filled Template/i })).toBeDisabled();

    cleanup();

    getMyPlanLimitsMock.mockResolvedValueOnce(
      makePlanSummary({ planName: 'Free', sites: 1, maxSites: 1, aiGenerations: 1, maxAi: 3 }),
    );
    render(<AiSiteGeneratorForm templates={SAMPLE_TEMPLATES} onSubmit={onSubmit} />);
    expect(
      await screen.findByText(/You have reached your Free plan limit of 1 active sites/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Generate Filled Template/i })).toBeDisabled();
    expect(onSubmit).not.toHaveBeenCalled();

    cleanup();

    getMyPlanLimitsMock.mockResolvedValueOnce(
      makePlanSummary({ bypassed: true, planName: 'Creator Pro', sites: 35, aiGenerations: 1 }),
    );
    render(<AiSiteGeneratorForm templates={SAMPLE_TEMPLATES} onSubmit={onSubmit} />);
    expect(
      await screen.findByText(/Sites: 35 · AI credits: 1 used this month \(Admin bypass\)/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Generate Filled Template/i })).not.toBeDisabled();
  });

  it('shows a retryable alert when plan limits or generation fail with a network error and recovers on Retry', async () => {
    getMyPlanLimitsMock
      .mockRejectedValueOnce({ code: 'ERR_NETWORK', message: 'Network Error' })
      .mockResolvedValueOnce(makePlanSummary({ aiGenerations: 1, maxAi: 15 }));

    const onSubmit = vi
      .fn()
      .mockRejectedValueOnce({ code: 'ERR_NETWORK', message: 'Network Error' })
      .mockResolvedValueOnce(undefined);

    render(<AiSiteGeneratorForm templates={SAMPLE_TEMPLATES} onSubmit={onSubmit} />);

    // Initial quota load failure shows Retry button
    const quotaAlert = await screen.findByRole('alert');
    expect(quotaAlert).toHaveTextContent(/load your plan and AI credit usage/i);
    fireEvent.click(screen.getByRole('button', { name: /^Retry$/i }));

    expect(await screen.findByText('Starter plan')).toBeInTheDocument();

    // Fill valid form and hit transient submit network error
    fireEvent.change(screen.getByLabelText(/Business \/ Site Name/i), {
      target: { value: '  Aurora Cloud  ' },
    });
    fireEvent.change(screen.getByLabelText(/What Does Your Site Offer/i), {
      target: { value: '  Automated deployment pipelines for distributed teams.  ' },
    });
    fireEvent.change(screen.getByLabelText(/Target Audience/i), {
      target: { value: 'Platform engineers' },
    });
    fireEvent.change(screen.getByLabelText(/Primary Button Text/i), {
      target: { value: 'Start Free Trial' },
    });
    fireEvent.change(screen.getByLabelText(/Contact Email/i), {
      target: { value: 'hello@auroracloud.example' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Generate Filled Template/i }));

    const submitAlert = await screen.findByRole('alert');
    expect(submitAlert).toHaveTextContent(/generate your AI website/i);
    fireEvent.click(screen.getByRole('button', { name: /^Retry$/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(2);
    });
    expect(onSubmit).toHaveBeenLastCalledWith({
      name: 'Aurora Cloud',
      description: 'Automated deployment pipelines for distributed teams.',
      audience: 'Platform engineers',
      ctaLabel: 'Start Free Trial',
      contactEmail: 'hello@auroracloud.example',
    });
  });
});

describe('useBuilderStore.generateAiWebsite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBuilderStore.getState().resetWorkspace();
  });

  it('stores the generated AI website, sets activeWebsiteId/activePageId, and returns metadata', async () => {
    aiGenerateWebsiteMock.mockResolvedValueOnce({
      data: {
        website: {
          id: 'ws-ai-1',
          name: 'Northstar Electrical',
          status: 'DRAFT',
          updated_at: '2026-05-01T10:00:00.000Z',
          revision: 1,
          source_template_id: 'tpl-business',
          content: {
            templateId: 'business',
            activePageId: 'page-home',
            pages: [
              {
                id: 'page-home',
                name: 'Home',
                slug: '/',
                sections: [],
              },
            ],
          },
        },
        meta: {
          templateId: 'business',
          templateName: 'Business Pro',
          generationMode: 'llm',
          provider: 'gemini',
        },
      },
    });

    const result = await useBuilderStore.getState().generateAiWebsite({
      name: 'Northstar Electrical',
      industry: 'Home Services',
      description: 'Commercial electrical installation and maintenance.',
    });

    expect(aiGenerateWebsiteMock).toHaveBeenCalledWith({
      name: 'Northstar Electrical',
      industry: 'Home Services',
      description: 'Commercial electrical installation and maintenance.',
    });
    expect(result).toEqual({
      id: 'ws-ai-1',
      meta: {
        templateId: 'business',
        templateName: 'Business Pro',
        generationMode: 'llm',
        provider: 'gemini',
      },
    });

    const state = useBuilderStore.getState();
    expect(state.activeWebsiteId).toBe('ws-ai-1');
    expect(state.activePageId).toBe('page-home');
    expect(state.websites.some((site) => site.id === 'ws-ai-1')).toBe(true);
    expect(state.history).toHaveLength(1);
    expect(state.historyIndex).toBe(0);
  });

  it('propagates API quota errors without adding an empty website to state', async () => {
    const apiError = {
      response: { status: 429, data: { message: 'Monthly AI generation limit reached' } },
    };
    aiGenerateWebsiteMock.mockRejectedValueOnce(apiError);

    const beforeCount = useBuilderStore.getState().websites.length;
    await expect(
      useBuilderStore.getState().generateAiWebsite({
        name: 'Blocked Brand',
        description: 'This request should fail loudly with a quota error.',
      }),
    ).rejects.toBe(apiError);

    expect(useBuilderStore.getState().websites).toHaveLength(beforeCount);
  });
});
