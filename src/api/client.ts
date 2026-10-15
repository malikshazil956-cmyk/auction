const TOKEN_STORAGE_KEY = 'jaap_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function removeStoredToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export async function apiRequest<T = any>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: any;
    isFormData?: boolean;
    headers?: Record<string, string>;
  } = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let bodyContent = options.body;
  if (options.body && !options.isFormData) {
    headers['Content-Type'] = 'application/json';
    bodyContent = JSON.stringify(options.body);
  }

  const response = await fetch(path, {
    method: options.method || 'GET',
    headers,
    body: bodyContent
  });

  if (!response.ok) {
    let errorMsg = 'An unexpected error occurred.';
    try {
      const errData = await response.json();
      errorMsg = errData.error || errData.message || errorMsg;
      if (errData.details && Array.isArray(errData.details)) {
        errorMsg += ` (${errData.details.join(', ')})`;
      }
    } catch {
      errorMsg = await response.text() || `Request failed with status ${response.status}`;
    }
    const error: any = new Error(errorMsg);
    error.status = response.status;
    throw error;
  }

  // Handle CSV or non-JSON if needed
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  }
  return response.text() as unknown as T;
}
