import { encodeBody, parseMoneyJson } from './payment-model.js';
import { errorMessage, connectionMessage } from './api-errors.js';

export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function api(path, method = 'GET', body) {
  const language = globalThis.document?.documentElement.lang || 'ru';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    let response;
    try {
      response = await fetch((import.meta.env?.VITE_API_BASE || '/api/v1') + path, {
        method,
        credentials: 'include',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: encodeBody(body) } : {}),
      });
    } catch {
      throw new ApiError(
        connectionMessage(controller.signal.aborted ? 'timeout' : 'network', language),
        0,
      );
    }
    if (response.status === 204) return null;
    let data = null;
    try {
      data = parseMoneyJson(await response.text());
    } catch {
      if (controller.signal.aborted) throw new ApiError(connectionMessage('timeout', language), 0);
      if (response.ok) throw new ApiError(connectionMessage('invalid', language), 502);
    }
    if (!response.ok) {
      const route = path.split('?')[0];
      if (
        response.status === 401 &&
        !['/auth/me', '/auth/login', '/auth/logout'].includes(route) &&
        data?.code === 'AUTHENTICATION_REQUIRED'
      ) {
        window.dispatchEvent(new Event('pulse:session-expired'));
      }
      const failure = new ApiError(
        errorMessage(data?.code, language) || data?.message || 'HTTP ' + response.status,
        response.status,
        data?.fields || {},
      );
      failure.code = data?.code;
      throw failure;
    }
    if (!data || typeof data !== 'object')
      throw new ApiError(connectionMessage('invalid', language), 502);
    return data;
  } finally {
    clearTimeout(timer);
  }
}
