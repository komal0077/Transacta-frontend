export type PlanType = 'FREE' | 'PRO';

export interface UsageLimitResponse {
  used: number;
  limit: number;
  /** Derived server-side; true once usage reaches ~80% of limit. */
  nearLimit?: boolean;
}

export interface TenantUsageResponse {
  plan: string; // 'FREE' | 'PRO'
  users: UsageLimitResponse;
  documents: UsageLimitResponse;
  questionsToday: UsageLimitResponse;
}

export interface ChangePlanRequest {
  plan: string;
}

export interface TenantSummaryResponse {
  id: number;
  name: string;
  slug: string;
  plan: string;
  status: string;
  userCount: number;
  documentCount: number;
  createdAt: string;
}
