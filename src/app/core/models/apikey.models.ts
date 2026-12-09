export interface CreateApiKeyRequest {
  name: string;
  allowedDomains?: string[] | null;
}

export interface ApiKeyCreatedResponse {
  id: number;
  name: string;
  apiKey: string; // raw key — shown once
}

export interface ApiKeyResponse {
  id: number;
  name: string;
  keyPrefix: string;
  revoked: boolean;
  allowedDomains: string[];
  lastUsedAt: string | null;
  createdAt: string;
}

export interface ApiUsageSummaryResponse {
  requestsLast24h: number;
  errorsLast24h: number;
  rateLimitPerMinute: number;
}
