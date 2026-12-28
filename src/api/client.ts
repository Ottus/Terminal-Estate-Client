import type {
  AuthSession,
  EstateOverview,
  JournalVerifyResponse,
  MissingJournalRow,
  PagedResponse,
  ProblemDetailError,
  TerminalDetail,
  TerminalJournalView,
  TerminalSummary,
} from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly correlationId?: string;

  constructor(problem: ProblemDetailError) {
    super(problem.detail);
    this.status = problem.status;
    this.title = problem.title;
    this.correlationId = problem.correlationId;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let title = res.statusText || 'Request failed';
    let detail = `HTTP ${res.status}`;
    let correlationId: string | undefined;
    try {
      const body = (await res.json()) as Partial<ProblemDetailError>;
      if (body.title) title = body.title;
      if (body.detail) detail = body.detail;
      if (body.correlationId) correlationId = body.correlationId;
    } catch {
      // keep HTTP fallback
    }
    throw new ApiError({ status: res.status, title, detail, correlationId });
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const api = {
  async login(email: string, password: string): Promise<AuthSession> {
    const data = await requestJson<{
      accessToken: string;
      userId: string;
      role: AuthSession['role'];
      branchCode: string | null;
      regionCode: string | null;
    }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return {
      accessToken: data.accessToken,
      userId: data.userId,
      email,
      role: data.role,
      branchCode: data.branchCode,
      regionCode: data.regionCode,
    };
  },

  register(email: string, password: string, branchCode: string, regionCode: string) {
    return requestJson('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        branchCode,
        regionCode: regionCode.trim() ? regionCode.trim() : undefined,
      }),
    });
  },

  logoutAll(token: string) {
    return requestJson<void>('/api/v1/auth/logout-all', { method: 'POST' }, token);
  },

  getOverview(token: string) {
    return requestJson<EstateOverview>('/api/v1/estate/overview', {}, token);
  },

  listTerminals(
    token: string,
    params: {
      connectivityState?: string;
      geoComplianceState?: string;
      ptsaHealth?: string;
      ptspCode?: string;
      includeHistorical?: boolean;
      page?: number;
      size?: number;
    },
  ) {
    const qs = new URLSearchParams();
    if (params.connectivityState) qs.set('connectivityState', params.connectivityState);
    if (params.geoComplianceState) qs.set('geoComplianceState', params.geoComplianceState);
    if (params.ptsaHealth) qs.set('ptsaHealth', params.ptsaHealth);
    if (params.ptspCode) qs.set('ptspCode', params.ptspCode);
    if (params.includeHistorical) qs.set('includeHistorical', 'true');
    qs.set('page', String(params.page ?? 0));
    qs.set('size', String(params.size ?? 25));
    return requestJson<PagedResponse<TerminalSummary>>(
      `/api/v1/estate/terminals?${qs.toString()}`,
      {},
      token,
    );
  },

  getTerminalDetail(token: string, assignmentId: string) {
    return requestJson<TerminalDetail>(`/api/v1/estate/terminals/${assignmentId}`, {}, token);
  },

  getTerminalJournals(token: string, assignmentId: string, date: string) {
    return requestJson<TerminalJournalView>(
      `/api/v1/journals/terminals/${assignmentId}?date=${encodeURIComponent(date)}`,
      {},
      token,
    );
  },

  archiveTerminalDay(token: string, assignmentId: string, date: string) {
    return requestJson<{ archived: boolean; archivedEntries: number; manifestVersion: number }>(
      `/api/v1/journals/terminals/${assignmentId}/archive?date=${encodeURIComponent(date)}`,
      { method: 'POST' },
      token,
    );
  },

  verifyArchivedDay(token: string, assignmentId: string, date: string) {
    return requestJson<JournalVerifyResponse>(
      `/api/v1/journals/terminals/${assignmentId}/verify?date=${encodeURIComponent(date)}`,
      {},
      token,
    );
  },

  listMissingJournals(token: string) {
    return requestJson<MissingJournalRow[]>('/api/v1/journals/missing', {}, token);
  },

  requestRemoteAction(token: string, assignmentId: string, action: string, reason: string) {
    return requestJson<void>(
      `/api/v1/remote/terminals/${assignmentId}/actions`,
      {
        method: 'POST',
        body: JSON.stringify({ action, reason }),
      },
      token,
    );
  },

  async downloadComplianceExport(
    token: string,
    type: string,
    format: 'csv' | 'json',
    from?: string,
    to?: string,
  ): Promise<{ filename: string; blob: Blob }> {
    const qs = new URLSearchParams({ type, format });
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const res = await fetch(`/api/v1/compliance/export?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      let title = res.statusText || 'Export failed';
      try {
        const body = (await res.json()) as Partial<ProblemDetailError>;
        if (body.detail) detail = body.detail;
        if (body.title) title = body.title;
      } catch {
        // fallback
      }
      throw new ApiError({ status: res.status, title, detail });
    }
    const filename = `${type.toLowerCase().replace(/_/g, '-')}.${format}`;
    return { filename, blob: await res.blob() };
  },
};
