const { resSucesso } = require('../utils/retornoHttp');
const iotService = require('../services/iot.service');

function buildMeta(req) {
  return {
    requestId: req.id,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  };
}

function handleError(res, next, err) {
  if (err?.status) {
    return res.status(err.status).json({
      error: err.error || err.code || 'Erro IoT',
      message: err.message,
      ...(err.code ? { code: err.code } : {}),
      ...(err.details ? { details: err.details } : {}),
      requestId: res.getHeader('X-Request-ID'),
    });
  }
  return next(err);
}

const listarLojas = async (req, res, next) => {
  try {
    const lojas = await iotService.listarLojasHabilitadas(req.user, buildMeta(req));
    return resSucesso(res, 'Lojas IoT carregadas com sucesso', 200, lojas);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const obterResumoLoja = async (req, res, next) => {
  try {
    const resumo = await iotService.obterResumoLoja(req.user, req.params.lojaId, buildMeta(req));
    return resSucesso(res, 'Resumo IoT da loja carregado com sucesso', 200, resumo);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const criarSetor = async (req, res, next) => {
  try {
    const setor = await iotService.criarSetor(req.user, req.params.lojaId, req.body, buildMeta(req));
    return resSucesso(res, 'Setor criado com sucesso', 201, setor);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const criarDispositivo = async (req, res, next) => {
  try {
    const dispositivo = await iotService.criarDispositivo(
      req.user,
      req.params.lojaId,
      req.body,
      buildMeta(req)
    );
    return resSucesso(res, 'Dispositivo cadastrado com sucesso', 201, dispositivo);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const emitirEnrollment = async (req, res, next) => {
  try {
    const enrollment = await iotService.emitirEnrollment(
      req.user,
      req.params.deviceId,
      buildMeta(req)
    );
    return resSucesso(res, 'Token de enrollment emitido com sucesso', 201, enrollment);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const ativarDispositivo = async (req, res, next) => {
  try {
    const resultado = await iotService.ativarDispositivo(
      req.user,
      req.params.deviceId,
      req.body,
      buildMeta(req)
    );
    return resSucesso(res, 'Dispositivo ativado com sucesso', 200, resultado);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const desativarDispositivo = async (req, res, next) => {
  try {
    const resultado = await iotService.desativarDispositivo(
      req.user,
      req.params.deviceId,
      req.body,
      buildMeta(req)
    );
    return resSucesso(res, 'Dispositivo desativado com sucesso', 200, resultado);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const revogarCredencial = async (req, res, next) => {
  try {
    const resultado = await iotService.revogarCredencialDispositivo(
      req.user,
      req.params.deviceId,
      req.params.credentialId,
      req.body,
      buildMeta(req)
    );
    return resSucesso(res, 'Credencial revogada com sucesso', 200, resultado);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const enviarComando = async (req, res, next) => {
  try {
    const comando = await iotService.enviarComandoIluminacao(
      req.user,
      req.params.deviceId,
      req.body,
      buildMeta(req)
    );
    return resSucesso(res, 'Comando enfileirado com sucesso', 201, comando);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const consultarComando = async (req, res, next) => {
  try {
    const comando = await iotService.consultarComando(
      req.user,
      req.params.deviceId,
      req.params.commandId,
      buildMeta(req)
    );
    return resSucesso(res, 'Comando consultado com sucesso', 200, comando);
  } catch (err) {
    return handleError(res, next, err);
  }
};

const listarEventos = async (req, res, next) => {
  try {
    const eventos = await iotService.listarEventosDispositivo(
      req.user,
      req.params.deviceId,
      req.query,
      buildMeta(req)
    );
    return resSucesso(res, 'Eventos carregados com sucesso', 200, eventos);
  } catch (err) {
    return handleError(res, next, err);
  }
};

module.exports = {
  listarLojas,
  obterResumoLoja,
  criarSetor,
  criarDispositivo,
  emitirEnrollment,
  ativarDispositivo,
  desativarDispositivo,
  revogarCredencial,
  enviarComando,
  consultarComando,
  listarEventos,
};
