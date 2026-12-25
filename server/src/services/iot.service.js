const { randomUUID } = require('crypto');
const prisma = require('../utils/prisma');
const { canAccessRegion } = require('../utils/access.utils');
const logService = require('./log.service');
const iotClient = require('./iotClient.service');

const ROLES_OPERACAO = ['ADMINISTRADOR', 'DIRETOR', 'GERENTE', 'COORDENADOR', 'GESTOR'];
const ROLES_PROVISIONAMENTO = ['ADMINISTRADOR', 'DIRETOR', 'GERENTE', 'COORDENADOR'];
const DEFAULT_COMMAND_TTL_MS = 5 * 60 * 1000;
const ONLINE_WINDOW_MS = 5 * 60 * 1000;

function createDomainError(status, message, code = 'IOT_FORBIDDEN') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function assertCanAccessLoja(user, loja, { requireProvisioning = false } = {}) {
  if (!user) {
    throw createDomainError(401, 'Não autenticado', 'UNAUTHENTICATED');
  }

  const allowedRoles = requireProvisioning ? ROLES_PROVISIONAMENTO : ROLES_OPERACAO;
  if (!allowedRoles.includes(user.role)) {
    throw createDomainError(403, 'Acesso negado para esta operação IoT.', 'FORBIDDEN_ROLE');
  }

  if (!loja || !loja.ativo) {
    throw createDomainError(404, 'Loja não encontrada ou inativa.', 'STORE_NOT_FOUND');
  }

  if (['ADMINISTRADOR', 'DIRETOR'].includes(user.role)) {
    return;
  }

  if (['GERENTE', 'COORDENADOR'].includes(user.role)) {
    if (!canAccessRegion(user, loja.regiao)) {
      throw createDomainError(
        403,
        'Acesso negado: loja fora da sua regional permitida.',
        'FORBIDDEN_REGION'
      );
    }
    return;
  }

  if (user.role === 'GESTOR') {
    if (!user.lojaId || user.lojaId !== loja.id) {
      throw createDomainError(
        403,
        'Acesso negado: você só pode operar dispositivos da sua loja.',
        'FORBIDDEN_STORE'
      );
    }
    return;
  }

  throw createDomainError(403, 'Acesso negado.', 'FORBIDDEN');
}

function isUserAllowedOnLoja(user, loja, options) {
  try {
    assertCanAccessLoja(user, loja, options);
    return true;
  } catch {
    return false;
  }
}

function buildContext(user, meta = {}) {
  return {
    auditUserId: user?.id,
    requestId: meta.requestId,
  };
}

async function listarLojasHabilitadas(user, meta = {}, options = {}) {
  const ctx = buildContext(user, meta);
  const { stores: iotStores = [] } = await iotClient.listStores(ctx);
  const externalIds = iotStores.map((s) => s.externalId).filter(Boolean);

  if (!externalIds.length) {
    return [];
  }

  const lojasSgm = await prisma.loja.findMany({
    where: {
      id: { in: externalIds },
      ativo: true,
    },
    orderBy: [{ regiao: 'asc' }, { numero: 'asc' }],
  });

  const lojaById = new Map(lojasSgm.map((l) => [l.id, l]));
  const resultado = [];

  for (const iotStore of iotStores) {
    const loja = lojaById.get(iotStore.externalId);
    if (!loja || !isUserAllowedOnLoja(user, loja, options)) {
      continue;
    }

    resultado.push({
      lojaId: loja.id,
      numero: loja.numero,
      nome: loja.nome,
      regiao: loja.regiao,
      iotStoreId: iotStore.id,
      iotStoreName: iotStore.name,
    });
  }

  return resultado.sort((a, b) => a.regiao.localeCompare(b.regiao) || a.numero - b.numero);
}

async function resolverLojaAutorizada(user, lojaId, meta = {}, options = {}) {
  const loja = await prisma.loja.findUnique({ where: { id: lojaId } });
  assertCanAccessLoja(user, loja, options);

  const ctx = buildContext(user, meta);
  const { stores: iotStores = [] } = await iotClient.listStores(ctx);
  const iotStore = iotStores.find((item) => item.externalId === loja.id);

  if (!iotStore) {
    throw createDomainError(
      403,
      'Esta loja ainda não está habilitada na plataforma IoT.',
      'IOT_STORE_NOT_ENABLED'
    );
  }

  return { loja, iotStore, ctx };
}

async function resolverDispositivoAutorizado(user, deviceId, meta = {}, options = {}) {
  const ctx = buildContext(user, meta);
  const { device } = await iotClient.getDevice(deviceId, ctx);
  const lojasPermitidas = await listarLojasHabilitadas(user, meta, options);

  for (const lojaInfo of lojasPermitidas) {
    const { sectors = [] } = await iotClient.listSectors(lojaInfo.iotStoreId, ctx);
    const sector = sectors.find((item) => item.id === device.sectorId);
    if (sector) {
      return {
        device,
        sector,
        lojaInfo,
        ctx,
      };
    }
  }

  throw createDomainError(
    403,
    'Acesso negado: dispositivo fora do seu escopo regional ou unidade.',
    'FORBIDDEN_DEVICE'
  );
}

function resumirTelemetriaDispositivo(device, events = []) {
  const ultimoEstado = events.find((e) => e.eventType === 'STATE_REPORTED') || null;
  const ultimoHeartbeat = events.find((e) => e.eventType === 'HEARTBEAT') || null;
  const lastSeenMs = device.lastSeenAt ? Date.parse(device.lastSeenAt) : NaN;
  const onlineEstimado = Number.isFinite(lastSeenMs)
    ? Date.now() - lastSeenMs <= ONLINE_WINDOW_MS
    : false;

  return {
    ...device,
    onlineEstimado,
    ultimoEstadoReportado: ultimoEstado
      ? {
          state: ultimoEstado.payload?.state ?? null,
          commandId: ultimoEstado.payload?.commandId ?? null,
          occurredAt: ultimoEstado.occurredAt,
          receivedAt: ultimoEstado.receivedAt,
        }
      : null,
    ultimoHeartbeatAt: ultimoHeartbeat?.receivedAt ?? null,
  };
}

async function registrarAuditoria(user, acao, detalhes, meta = {}) {
  await logService.registrar({
    usuarioId: user.id,
    acao,
    modulo: 'IOT',
    detalhes,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });
}

async function obterResumoLoja(user, lojaId, meta = {}) {
  const { loja, iotStore, ctx } = await resolverLojaAutorizada(user, lojaId, meta);
  const { sectors = [] } = await iotClient.listSectors(iotStore.id, ctx);

  const setoresComDispositivos = await Promise.all(
    sectors.map(async (sector) => {
      const { devices = [] } = await iotClient.listDevicesBySector(iotStore.id, sector.id, ctx);
      const dispositivos = await Promise.all(
        devices.map(async (device) => {
          const { events = [] } = await iotClient.listDeviceEvents(device.id, { limit: 10 }, ctx);
          return resumirTelemetriaDispositivo(device, events);
        })
      );

      return {
        ...sector,
        dispositivos,
      };
    })
  );

  return {
    loja: {
      id: loja.id,
      numero: loja.numero,
      nome: loja.nome,
      regiao: loja.regiao,
      iotStoreId: iotStore.id,
    },
    setores: setoresComDispositivos,
  };
}

async function criarSetor(user, lojaId, body, meta = {}) {
  const { loja, iotStore, ctx } = await resolverLojaAutorizada(user, lojaId, meta, {
    requireProvisioning: true,
  });

  const payload = {
    name: body.name,
    ...(body.description !== undefined ? { description: body.description } : {}),
    ...(body.parentId !== undefined ? { parentId: body.parentId } : {}),
    ...(body.externalId !== undefined ? { externalId: body.externalId } : {}),
  };

  const { sector } = await iotClient.createSector(iotStore.id, payload, ctx);

  await registrarAuditoria(
    user,
    'IOT_SECTOR_CREATED',
    {
      lojaId: loja.id,
      iotStoreId: iotStore.id,
      sectorId: sector.id,
      name: sector.name,
    },
    meta
  );

  return sector;
}

async function criarDispositivo(user, lojaId, body, meta = {}) {
  const { loja, iotStore, ctx } = await resolverLojaAutorizada(user, lojaId, meta, {
    requireProvisioning: true,
  });

  const payload = {
    deviceUid: body.deviceUid,
    name: body.name,
    function: body.function || 'LIGHTING',
    sectorId: body.sectorId,
    ...(body.firmwareVersion !== undefined ? { firmwareVersion: body.firmwareVersion } : {}),
  };

  const { device } = await iotClient.createDevice(iotStore.id, payload, ctx);

  await registrarAuditoria(
    user,
    'IOT_DEVICE_CREATED',
    {
      lojaId: loja.id,
      iotStoreId: iotStore.id,
      deviceId: device.id,
      deviceUid: device.deviceUid,
      sectorId: device.sectorId,
    },
    meta
  );

  return device;
}

async function emitirEnrollment(user, deviceId, meta = {}) {
  const { device, lojaInfo, ctx } = await resolverDispositivoAutorizado(user, deviceId, meta, {
    requireProvisioning: true,
  });

  const { enrollment } = await iotClient.issueEnrollment(device.id, ctx);

  // Nunca grava enrollmentToken em LogAuditoria
  await registrarAuditoria(
    user,
    'IOT_ENROLLMENT_ISSUED',
    {
      lojaId: lojaInfo.lojaId,
      deviceId: device.id,
      enrollmentId: enrollment.enrollmentId,
      expiresAt: enrollment.expiresAt,
    },
    meta
  );

  return enrollment;
}

async function ativarDispositivo(user, deviceId, body = {}, meta = {}) {
  const { device, lojaInfo, ctx } = await resolverDispositivoAutorizado(user, deviceId, meta, {
    requireProvisioning: true,
  });

  const payload = body.reasonCode ? { reasonCode: body.reasonCode } : {};
  const result = await iotClient.activateDevice(device.id, payload, ctx);

  await registrarAuditoria(
    user,
    'IOT_DEVICE_ACTIVATED',
    {
      lojaId: lojaInfo.lojaId,
      deviceId: device.id,
      changed: result.changed,
      reasonCode: body.reasonCode || null,
    },
    meta
  );

  return result;
}

async function desativarDispositivo(user, deviceId, body = {}, meta = {}) {
  const { device, lojaInfo, ctx } = await resolverDispositivoAutorizado(user, deviceId, meta, {
    requireProvisioning: true,
  });

  const payload = body.reasonCode ? { reasonCode: body.reasonCode } : {};
  const result = await iotClient.disableDevice(device.id, payload, ctx);

  await registrarAuditoria(
    user,
    'IOT_DEVICE_DISABLED',
    {
      lojaId: lojaInfo.lojaId,
      deviceId: device.id,
      changed: result.changed,
      reasonCode: body.reasonCode || null,
    },
    meta
  );

  return result;
}

async function revogarCredencialDispositivo(user, deviceId, credentialId, body = {}, meta = {}) {
  const { device, lojaInfo, ctx } = await resolverDispositivoAutorizado(user, deviceId, meta, {
    requireProvisioning: true,
  });

  const payload = body.reasonCode ? { reasonCode: body.reasonCode } : {};
  const result = await iotClient.revokeDeviceCredential(device.id, credentialId, payload, ctx);

  await registrarAuditoria(
    user,
    'IOT_DEVICE_CREDENTIAL_REVOKED',
    {
      lojaId: lojaInfo.lojaId,
      deviceId: device.id,
      credentialId,
      revoked: result.revoked,
      reasonCode: body.reasonCode || null,
    },
    meta
  );

  return result;
}

async function enviarComandoIluminacao(user, deviceId, body, meta = {}) {
  const { device, lojaInfo, ctx } = await resolverDispositivoAutorizado(user, deviceId, meta);

  const idempotencyKey = body.idempotencyKey || randomUUID();
  const ttlMs = body.ttlSeconds ? Number(body.ttlSeconds) * 1000 : DEFAULT_COMMAND_TTL_MS;
  const expiresAt = body.expiresAt || new Date(Date.now() + ttlMs).toISOString();

  const { command } = await iotClient.createCommand(
    device.id,
    {
      commandType: 'LIGHTING_SET',
      payload: { state: body.state },
      idempotencyKey,
      expiresAt,
      requestedBy: user.id,
    },
    ctx
  );

  await registrarAuditoria(
    user,
    'IOT_COMMAND_CREATED',
    {
      lojaId: lojaInfo.lojaId,
      deviceId: device.id,
      commandId: command.id,
      state: body.state,
      idempotencyKey,
    },
    meta
  );

  return command;
}

async function consultarComando(user, deviceId, commandId, meta = {}) {
  const { device, ctx } = await resolverDispositivoAutorizado(user, deviceId, meta);
  const { command } = await iotClient.getCommand(device.id, commandId, ctx);
  return command;
}

async function listarEventosDispositivo(user, deviceId, query = {}, meta = {}) {
  const { device, ctx } = await resolverDispositivoAutorizado(user, deviceId, meta);
  const limit = query.limit ? Number(query.limit) : 20;
  const { events = [] } = await iotClient.listDeviceEvents(device.id, { limit }, ctx);
  return events;
}

module.exports = {
  ROLES_OPERACAO,
  ROLES_PROVISIONAMENTO,
  assertCanAccessLoja,
  listarLojasHabilitadas,
  obterResumoLoja,
  criarSetor,
  criarDispositivo,
  emitirEnrollment,
  ativarDispositivo,
  desativarDispositivo,
  revogarCredencialDispositivo,
  enviarComandoIluminacao,
  consultarComando,
  listarEventosDispositivo,
};
