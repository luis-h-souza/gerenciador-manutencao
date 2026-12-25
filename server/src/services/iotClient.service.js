const logger = require('../utils/logger');

function createIotHttpError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function getConfig() {
  const baseUrl = process.env.IOT_API_BASE_URL?.trim().replace(/\/+$/, '');
  const clientId = process.env.IOT_API_CLIENT_ID?.trim();
  const clientSecret = process.env.IOT_API_CLIENT_SECRET?.trim();
  const timeoutMs = Number(process.env.IOT_API_TIMEOUT_MS || 10000);

  if (!baseUrl || !clientId || !clientSecret) {
    throw createIotHttpError(
      503,
      'IOT_INTEGRATION_NOT_CONFIGURED',
      'Integração com a IoT Platform API não configurada no servidor.'
    );
  }

  return {
    baseUrl,
    clientId,
    clientSecret,
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 10000,
  };
}

async function request(method, path, { body, auditUserId, requestId } = {}) {
  const { baseUrl, clientId, clientSecret, timeoutMs } = getConfig();
  const url = `${baseUrl}${path}`;

  const headers = {
    'X-Client-Id': clientId,
    'X-Client-Secret': clientSecret,
  };

  if (auditUserId) {
    headers['X-Audit-User-Id'] = String(auditUserId);
  }
  if (requestId) {
    headers['X-Request-ID'] = String(requestId);
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  let payload = null;
  let contentType = '';

  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });

    contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json();
    }
  } catch (err) {
    logger.error('Falha de comunicação com IoT Platform API', {
      method,
      path,
      requestId,
      errorName: err?.name || 'Error',
      ...(err?.cause?.code ? { causeCode: err.cause.code } : {}),
    });
    throw createIotHttpError(
      502,
      'IOT_API_UNAVAILABLE',
      'Não foi possível comunicar com a IoT Platform API.'
    );
  }

  if (!response.ok) {
    const remoteCode = payload?.error?.code || 'IOT_API_ERROR';
    const remoteMessage =
      payload?.error?.message || `Erro na IoT Platform API (HTTP ${response.status}).`;

    logger.warn('Erro retornado pela IoT Platform API', {
      method,
      path,
      status: response.status,
      code: remoteCode,
      requestId,
    });

    const err = createIotHttpError(response.status, remoteCode, remoteMessage);
    if (Array.isArray(payload?.error?.details)) {
      err.details = payload.error.details;
    }
    throw err;
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    logger.error('Resposta inválida da IoT Platform API', {
      method,
      path,
      status: response.status,
      ...(contentType ? { contentType } : {}),
      requestId,
    });
    throw createIotHttpError(
      502,
      'IOT_API_INVALID_RESPONSE',
      'Resposta inválida recebida da IoT Platform API.'
    );
  }

  return payload;
}

module.exports = {
  listStores: (ctx) => request('GET', '/v1/sgm/stores', ctx),
  getStore: (storeId, ctx) => request('GET', `/v1/sgm/stores/${encodeURIComponent(storeId)}`, ctx),
  listSectors: (storeId, ctx) =>
    request('GET', `/v1/sgm/stores/${encodeURIComponent(storeId)}/sectors`, ctx),
  createSector: (storeId, body, ctx) =>
    request('POST', `/v1/sgm/stores/${encodeURIComponent(storeId)}/sectors`, { ...ctx, body }),
  listDevicesBySector: (storeId, sectorId, ctx) =>
    request(
      'GET',
      `/v1/sgm/stores/${encodeURIComponent(storeId)}/sectors/${encodeURIComponent(sectorId)}/devices`,
      ctx
    ),
  createDevice: (storeId, body, ctx) =>
    request('POST', `/v1/sgm/stores/${encodeURIComponent(storeId)}/devices`, { ...ctx, body }),
  getDevice: (deviceId, ctx) =>
    request('GET', `/v1/sgm/devices/${encodeURIComponent(deviceId)}`, ctx),
  issueEnrollment: (deviceId, ctx) =>
    request('POST', `/v1/sgm/devices/${encodeURIComponent(deviceId)}/enrollments`, ctx),
  activateDevice: (deviceId, body, ctx) =>
    request('POST', `/v1/sgm/devices/${encodeURIComponent(deviceId)}/activate`, { ...ctx, body }),
  disableDevice: (deviceId, body, ctx) =>
    request('POST', `/v1/sgm/devices/${encodeURIComponent(deviceId)}/disable`, { ...ctx, body }),
  revokeDeviceCredential: (deviceId, credentialId, body, ctx) =>
    request(
      'POST',
      `/v1/sgm/devices/${encodeURIComponent(deviceId)}/credentials/${encodeURIComponent(credentialId)}/revoke`,
      { ...ctx, body }
    ),
  createCommand: (deviceId, body, ctx) =>
    request('POST', `/v1/sgm/devices/${encodeURIComponent(deviceId)}/commands`, { ...ctx, body }),
  getCommand: (deviceId, commandId, ctx) =>
    request(
      'GET',
      `/v1/sgm/devices/${encodeURIComponent(deviceId)}/commands/${encodeURIComponent(commandId)}`,
      ctx
    ),
  listDeviceEvents: (deviceId, { limit = 20 } = {}, ctx) =>
    request(
      'GET',
      `/v1/sgm/devices/${encodeURIComponent(deviceId)}/events?limit=${encodeURIComponent(limit)}`,
      ctx
    ),
};
