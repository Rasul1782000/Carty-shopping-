const API_BASE = '';

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data: T;
}

export async function apiRequest<T>(
  path: string,
  options?: RequestInit
): Promise<ApiResult<T>> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  const text = await response.text();
  let data: T;
  try {
    data = (text ? JSON.parse(text) : {}) as T;
  } catch {
    data = { error: text || `Request failed (${response.status})` } as T;
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}
