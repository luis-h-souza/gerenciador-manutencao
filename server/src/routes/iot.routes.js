const router = require('express').Router();
const { body, param, query } = require('express-validator');
const ctrl = require('../controllers/iot.controller');
const { autenticar, autorizar } = require('../middlewares/auth.middleware');
const { createRateLimiter } = require('../middlewares/rateLimiter');
const validate = require('../middlewares/validate');
const { ROLES_OPERACAO, ROLES_PROVISIONAMENTO } = require('../services/iot.service');

router.use(autenticar);

// Leitura e operação de iluminação (inclui GESTOR apenas na sua unidade)
router.get('/lojas', autorizar(...ROLES_OPERACAO), ctrl.listarLojas);

router.get(
  '/lojas/:lojaId/resumo',
  autorizar(...ROLES_OPERACAO),
  [param('lojaId').isUUID().withMessage('lojaId inválido')],
  validate,
  ctrl.obterResumoLoja
);

router.post(
  '/dispositivos/:deviceId/comandos',
  autorizar(...ROLES_OPERACAO),
  createRateLimiter,
  [
    param('deviceId').isUUID().withMessage('deviceId inválido'),
    body('state').isIn(['ON', 'OFF']).withMessage('state deve ser ON ou OFF'),
    body('idempotencyKey').optional().isString().trim().isLength({ min: 1, max: 255 }),
    body('ttlSeconds').optional().isInt({ min: 30, max: 86400 }),
    body('expiresAt').optional().isISO8601(),
  ],
  validate,
  ctrl.enviarComando
);

router.get(
  '/dispositivos/:deviceId/comandos/:commandId',
  autorizar(...ROLES_OPERACAO),
  [
    param('deviceId').isUUID().withMessage('deviceId inválido'),
    param('commandId').isUUID().withMessage('commandId inválido'),
  ],
  validate,
  ctrl.consultarComando
);

router.get(
  '/dispositivos/:deviceId/eventos',
  autorizar(...ROLES_OPERACAO),
  [
    param('deviceId').isUUID().withMessage('deviceId inválido'),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  ctrl.listarEventos
);

// Provisionamento e ciclo de vida (ADMIN, DIRETOR global; GERENTE e COORDENADOR nas suas regionais)
router.post(
  '/lojas/:lojaId/setores',
  autorizar(...ROLES_PROVISIONAMENTO),
  createRateLimiter,
  [
    param('lojaId').isUUID().withMessage('lojaId inválido'),
    body('name').isString().trim().notEmpty().withMessage('Nome do setor é obrigatório'),
    body('description').optional({ nullable: true }).isString().trim(),
    body('parentId').optional({ nullable: true }).isUUID().withMessage('parentId inválido'),
    body('externalId').optional({ nullable: true }).isString().trim().notEmpty(),
  ],
  validate,
  ctrl.criarSetor
);

router.post(
  '/lojas/:lojaId/dispositivos',
  autorizar(...ROLES_PROVISIONAMENTO),
  createRateLimiter,
  [
    param('lojaId').isUUID().withMessage('lojaId inválido'),
    body('deviceUid').isString().trim().notEmpty().withMessage('deviceUid é obrigatório'),
    body('name').isString().trim().notEmpty().withMessage('Nome do dispositivo é obrigatório'),
    body('function').optional().isIn(['LIGHTING']).withMessage('Função inválida'),
    body('sectorId').isUUID().withMessage('sectorId inválido'),
    body('firmwareVersion').optional({ nullable: true }).isString().trim().notEmpty(),
  ],
  validate,
  ctrl.criarDispositivo
);

router.post(
  '/dispositivos/:deviceId/enrollment',
  autorizar(...ROLES_PROVISIONAMENTO),
  createRateLimiter,
  [param('deviceId').isUUID().withMessage('deviceId inválido')],
  validate,
  ctrl.emitirEnrollment
);

router.post(
  '/dispositivos/:deviceId/ativar',
  autorizar(...ROLES_PROVISIONAMENTO),
  createRateLimiter,
  [
    param('deviceId').isUUID().withMessage('deviceId inválido'),
    body('reasonCode').optional().isString().trim().isLength({ min: 1, max: 128 }),
  ],
  validate,
  ctrl.ativarDispositivo
);

router.post(
  '/dispositivos/:deviceId/desativar',
  autorizar(...ROLES_PROVISIONAMENTO),
  createRateLimiter,
  [
    param('deviceId').isUUID().withMessage('deviceId inválido'),
    body('reasonCode').optional().isString().trim().isLength({ min: 1, max: 128 }),
  ],
  validate,
  ctrl.desativarDispositivo
);

router.post(
  '/dispositivos/:deviceId/credenciais/:credentialId/revogar',
  autorizar(...ROLES_PROVISIONAMENTO),
  createRateLimiter,
  [
    param('deviceId').isUUID().withMessage('deviceId inválido'),
    param('credentialId').isUUID().withMessage('credentialId inválido'),
    body('reasonCode').optional().isString().trim().isLength({ min: 1, max: 128 }),
  ],
  validate,
  ctrl.revogarCredencial
);

module.exports = router;
