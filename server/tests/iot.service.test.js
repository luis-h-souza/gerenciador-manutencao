const assert = require('node:assert/strict');
const test = require('node:test');

const {
  ROLES_OPERACAO,
  ROLES_PROVISIONAMENTO,
  assertCanAccessLoja,
} = require('../src/services/iot.service');

const lojaLimeira = {
  id: '5ce9543b-f0f1-4e2f-81dc-491c454527ee',
  numero: 246,
  nome: 'Limeira 246',
  regiao: 'SP 07',
  ativo: true,
};

const lojaOutraRegional = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  numero: 101,
  nome: 'Capital 101',
  regiao: 'SP 01A',
  ativo: true,
};

test('governança IoT: ADMINISTRADOR e DIRETOR têm acesso global em operação e provisionamento', () => {
  for (const role of ['ADMINISTRADOR', 'DIRETOR']) {
    const user = { id: 'u1', role, regiao: null, lojaId: null };
    assert.doesNotThrow(() => assertCanAccessLoja(user, lojaLimeira));
    assert.doesNotThrow(() =>
      assertCanAccessLoja(user, lojaLimeira, { requireProvisioning: true })
    );
    assert.doesNotThrow(() =>
      assertCanAccessLoja(user, lojaOutraRegional, { requireProvisioning: true })
    );
  }
});

test('governança IoT: GERENTE e COORDENADOR operam e provisionam apenas nas suas regionais', () => {
  for (const role of ['GERENTE', 'COORDENADOR']) {
    const regionalUser = { id: 'u2', role, regiao: 'SP 07 / SP 08', lojaId: null };

    assert.doesNotThrow(() => assertCanAccessLoja(regionalUser, lojaLimeira));
    assert.doesNotThrow(() =>
      assertCanAccessLoja(regionalUser, lojaLimeira, { requireProvisioning: true })
    );

    assert.throws(() => assertCanAccessLoja(regionalUser, lojaOutraRegional), {
      status: 403,
      code: 'FORBIDDEN_REGION',
    });
    assert.throws(
      () => assertCanAccessLoja(regionalUser, lojaOutraRegional, { requireProvisioning: true }),
      { status: 403, code: 'FORBIDDEN_REGION' }
    );
  }
});

test('governança IoT: grupo SP INTERIOR expande para SP 07 no acesso regional', () => {
  const gerenteInterior = { id: 'u3', role: 'GERENTE', regiao: 'SP INTERIOR', lojaId: null };
  assert.doesNotThrow(() =>
    assertCanAccessLoja(gerenteInterior, lojaLimeira, { requireProvisioning: true })
  );
  assert.throws(() => assertCanAccessLoja(gerenteInterior, lojaOutraRegional), {
    status: 403,
    code: 'FORBIDDEN_REGION',
  });
});

test('governança IoT: GESTOR opera apenas a própria loja e não acessa provisionamento', () => {
  const gestorLimeira = {
    id: 'u4',
    role: 'GESTOR',
    regiao: 'SP 07',
    lojaId: lojaLimeira.id,
  };

  assert.doesNotThrow(() => assertCanAccessLoja(gestorLimeira, lojaLimeira));
  assert.throws(() => assertCanAccessLoja(gestorLimeira, lojaOutraRegional), {
    status: 403,
    code: 'FORBIDDEN_STORE',
  });
  assert.throws(
    () => assertCanAccessLoja(gestorLimeira, lojaLimeira, { requireProvisioning: true }),
    { status: 403, code: 'FORBIDDEN_ROLE' }
  );
});

test('governança IoT: bloqueia loja inativa e perfis sem permissão', () => {
  const admin = { id: 'u1', role: 'ADMINISTRADOR' };
  const tecnico = { id: 'u5', role: 'TECNICO', regiao: 'SP 07' };

  assert.throws(() => assertCanAccessLoja(admin, { ...lojaLimeira, ativo: false }), {
    status: 404,
    code: 'STORE_NOT_FOUND',
  });
  assert.throws(() => assertCanAccessLoja(tecnico, lojaLimeira), {
    status: 403,
    code: 'FORBIDDEN_ROLE',
  });
  assert.equal(ROLES_OPERACAO.includes('GESTOR'), true);
  assert.equal(ROLES_PROVISIONAMENTO.includes('GESTOR'), false);
  assert.equal(ROLES_PROVISIONAMENTO.includes('GERENTE'), true);
  assert.equal(ROLES_PROVISIONAMENTO.includes('COORDENADOR'), true);
});
