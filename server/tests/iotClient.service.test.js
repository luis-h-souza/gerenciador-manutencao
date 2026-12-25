const assert = require('node:assert/strict');
const test = require('node:test');

const iotClient = require('../src/services/iotClient.service');
const logger = require('../src/utils/logger');

function withIotEnv(fn) {
  const prev = {
    IOT_API_BASE_URL: process.env.IOT_API_BASE_URL,
    IOT_API_CLIENT_ID: process.env.IOT_API_CLIENT_ID,
    IOT_API_CLIENT_SECRET: process.env.IOT_API_CLIENT_SECRET,
    IOT_API_TIMEOUT_MS: process.env.IOT_API_TIMEOUT_MS,
  };

  process.env.IOT_API_BASE_URL = 'http://iot-test.local';
  process.env.IOT_API_CLIENT_ID = 'test-client';
  process.env.IOT_API_CLIENT_SECRET = 'test-secret';
  process.env.IOT_API_TIMEOUT_MS = '5000';

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [key, value] of Object.entries(prev)) {
        if (value === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = value;
        }
      }
    });
}

test('iotClient rejeita resposta 2xx não-JSON com 502 IOT_API_INVALID_RESPONSE', async (t) => {
  await withIotEnv(async () => {
    const logged = [];
    t.mock.method(logger, 'error', (message, meta) => {
      logged.push({ message, meta });
    });
    t.mock.method(globalThis, 'fetch', async () =>
      new Response('<html><body>Vite</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })
    );

    await assert.rejects(() => iotClient.listStores({ requestId: 'req-html' }), {
      status: 502,
      code: 'IOT_API_INVALID_RESPONSE',
    });

    assert.equal(logged.length, 1);
    assert.equal(logged[0].message, 'Resposta inválida da IoT Platform API');
    assert.equal(logged[0].meta.contentType, 'text/html');
    assert.equal(logged[0].meta.requestId, 'req-html');
  });
});

test('iotClient registra causeCode em erro de rede e retorna 502 IOT_API_UNAVAILABLE', async (t) => {
  await withIotEnv(async () => {
    const logged = [];
    t.mock.method(logger, 'error', (message, meta) => {
      logged.push({ message, meta });
    });
    t.mock.method(globalThis, 'fetch', async () => {
      const cause = Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' });
      throw new TypeError('fetch failed', { cause });
    });

    await assert.rejects(() => iotClient.listStores({ requestId: 'req-net' }), {
      status: 502,
      code: 'IOT_API_UNAVAILABLE',
    });

    assert.equal(logged.length, 1);
    assert.equal(logged[0].message, 'Falha de comunicação com IoT Platform API');
    assert.equal(logged[0].meta.errorName, 'TypeError');
    assert.equal(logged[0].meta.causeCode, 'ECONNREFUSED');
    assert.equal(logged[0].meta.requestId, 'req-net');
  });
});

test('iotClient propaga erro JSON estruturado da IoT Platform API', async (t) => {
  await withIotEnv(async () => {
    t.mock.method(logger, 'warn', () => {});
    t.mock.method(globalThis, 'fetch', async () =>
      new Response(
        JSON.stringify({
          error: {
            code: 'PARENT_SECTOR_NOT_FOUND',
            message: 'Setor pai não encontrado.',
          },
        }),
        {
          status: 404,
          headers: { 'content-type': 'application/json' },
        }
      )
    );

    await assert.rejects(
      () => iotClient.createSector('store-1', { name: 'Setor A' }, { requestId: 'req-404' }),
      {
        status: 404,
        code: 'PARENT_SECTOR_NOT_FOUND',
        message: 'Setor pai não encontrado.',
      }
    );
  });
});
