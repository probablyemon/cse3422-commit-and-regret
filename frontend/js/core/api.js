// core/api
(() => {
'use strict';
const SS = (window.SS ||= {});
const { USE_MOCK, API_BASE } = SS['config'];

class ApiError extends Error {
  constructor(status, message, fields = {}) { super(message); this.status = status; this.fields = fields; }
}
let csrf = '';
const cache = new Map();

async function http(method, path, body) {
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method, credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...(method !== 'GET' && { 'X-CSRF-Token': csrf }) },
      body: body && JSON.stringify(body),
    });
  } catch { throw new ApiError(0, 'Cannot reach the server. Check your connection.'); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error?.message || 'Request failed.', data?.error?.fields);
  return data;
}

async function request(method, path, body) {
  const send = USE_MOCK ? SS['mock/server'].handle : http;
  const data = await send(method, path, body);
  if (data?.csrfToken) csrf = data.csrfToken;
  return data;
}

const api = {
  peek: (path) => cache.get(path),
  async get(path) {
    if (cache.has(path)) return cache.get(path);
    const data = await request('GET', path);
    cache.set(path, data);
    return data;
  },
  async send(method, path, body) {
    const data = await request(method, path, body);
    cache.clear();
    return data;
  },
};
SS['core/api'] = { ApiError, api };
})();
