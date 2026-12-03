export async function clientApi(path, { method = 'GET', body } = {}) {
  const headers = { 'X-Lumino-Request': '1' };
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers,
    body: headers['Content-Type'] ? JSON.stringify(body) : body,
    signal: AbortSignal.timeout(120000),
  });
  const result = response.status === 204 ? null : await response.json().catch(() => null);
  if (response.status === 401 && path.startsWith('/admin/') && path !== '/admin/login') {
    window.location.replace('/admin/login');
  }
  if (!response.ok) {
    throw Object.assign(new Error(result?.error || 'The service is unavailable. Please try again.'), { status: response.status, result });
  }
  return result;
}
