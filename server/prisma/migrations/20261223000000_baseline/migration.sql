-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TipoRotinaInfra" AS ENUM ('GERADOR_SEMANAL', 'INCENDIO_MENSAL_VISUAL', 'INCENDIO_BIMESTRAL_BOMBA');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMINISTRADOR', 'DIRETOR', 'GERENTE', 'COORDENADOR', 'GESTOR', 'OPERACAO', 'TECNICO');

-- CreateEnum
CREATE TYPE "PrioridadeTarefa" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'CRITICA');

-- CreateEnum
CREATE TYPE "StatusTarefa" AS ENUM ('PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "SegmentoChamado" AS ENUM ('AR_CONDICIONADO', 'CARRINHO_CLIENTE', 'CARRO_PIPA', 'LIMPEZA_ESGOTO', 'CIVIL', 'COZINHA_REFEITORIO', 'ELETRICA', 'TRANSPALETEIRA', 'EMPILHADEIRA', 'GERADOR', 'HIDRAULICA', 'LAUDOS', 'NOBREAK', 'MATERIAL_MANUTENCAO', 'PINTURA', 'REFRIGERACAO', 'REFRIGERACAO_PECAS', 'SERRALHERIA', 'SISTEMA_INCENDIO', 'LOCACAO', 'LIMPEZA', 'TRATAMENTO_AGUA', 'PORTA_PALETES', 'FERRAMENTAS', 'COMUNICACAO_VISUAL', 'ELEVADORES', 'ESTEIRAS', 'TELHADO', 'CHECKOUT', 'VIDRACARIA', 'FATIADORA', 'SERRA_FITA', 'EMBALADORA', 'MAQUINA_VACUO', 'LAVA_LOUCA', 'CAFETERIA', 'SISTEMA_SOM', 'FRENTE_CAIXA', 'GALERIAS', 'FRETE', 'OUTROS');

-- CreateEnum
CREATE TYPE "StatusChamado" AS ENUM ('AGUARDANDO_APROVACAO', 'AGUARDANDO_OM_ENTREGA', 'FINALIZADO', 'ALUGUEL_OUTROS', 'PCI', 'LAUDOS');

-- CreateEnum
CREATE TYPE "StatusMovimentacao" AS ENUM ('PENDENTE', 'ENVIADO', 'RECEBIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TipoEquipamento" AS ENUM ('EMPILHADEIRA_ELETRICA', 'EMPILHADEIRA_COMBUSTAO', 'EMPILHADEIRA_PATOLADA', 'MAQUINA_MOER_CARNE', 'SERRA_FITA', 'EMBALADORA_VACUO', 'FATIADORA', 'FATIADORA_GRANDE', 'ELEVADOR', 'ILHASELF', 'ESCADA_ROLANTE');

-- CreateEnum
CREATE TYPE "TipoCarrinho" AS ENUM ('MARIA_GORDA', 'SUPERCAR', 'DOIS_ANDARES', 'PRANCHA', 'PRANCHA_PERECIVEIS', 'CARRINHO_ABASTECIMENTO', 'ESCADA', 'BEBE_CONFORTO', 'CARRINHO_MOTORIZADO', 'ESCADA_ABASTECIMENTO');

-- CreateTable
CREATE TABLE "lojas" (
    "id" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "regiao" TEXT NOT NULL,
    "telefone" TEXT,
    "endereco" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lojas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'TECNICO',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "regiao" TEXT,
    "lojaId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revogado" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessoes" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tarefas" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "prioridade" "PrioridadeTarefa" NOT NULL DEFAULT 'MEDIA',
    "status" "StatusTarefa" NOT NULL DEFAULT 'PENDENTE',
    "areResponsavel" TEXT NOT NULL,
    "regiao" TEXT,
    "unidade" TEXT,
    "dataPrevisao" TIMESTAMP(3),
    "dataConclusao" TIMESTAMP(3),
    "criadoPorId" TEXT NOT NULL,
    "atribuidoParaId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tarefas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificacoes" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "mensagem" TEXT NOT NULL,
    "lida" BOOLEAN NOT NULL DEFAULT false,
    "tarefaId" TEXT,
    "usuarioId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logs_auditoria" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "modulo" TEXT NOT NULL,
    "detalhes" JSONB,
    "ip" TEXT,
    "userAgent" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logs_auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "controle_chamados" (
    "id" TEXT NOT NULL,
    "dataAbertura" TIMESTAMP(3) NOT NULL,
    "numeroChamado" TEXT NOT NULL,
    "segmento" "SegmentoChamado" NOT NULL,
    "empresa" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "regiao" TEXT,
    "unidade" TEXT,
    "numeroOrcamento" TEXT,
    "solicitacao" TEXT,
    "dataAprovacao" TIMESTAMP(3),
    "numeroOM" TEXT,
    "valor" DECIMAL(12,2),
    "status" "StatusChamado" NOT NULL DEFAULT 'AGUARDANDO_APROVACAO',
    "mauUso" BOOLEAN NOT NULL DEFAULT false,
    "ativoId" TEXT,
    "dataResolucao" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "controle_chamados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fornecedores" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "email" TEXT,
    "segmento" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "regiao" TEXT,
    "cnae" TEXT,
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fornecedores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metas_orcamentarias" (
    "id" TEXT NOT NULL,
    "regiao" TEXT NOT NULL,
    "unidade" TEXT,
    "ano" INTEGER NOT NULL,
    "mes" INTEGER NOT NULL,
    "valorMeta" DECIMAL(12,2) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "metas_orcamentarias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pecas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "quantidadeEstoque" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pecas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entradas_pecas" (
    "id" TEXT NOT NULL,
    "pecaId" TEXT NOT NULL,
    "dataEntrada" TIMESTAMP(3) NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "valorUnitario" DECIMAL(10,2) NOT NULL,
    "fornecedor" TEXT NOT NULL,
    "numeroNotaFiscal" TEXT,
    "total" DECIMAL(12,2) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entradas_pecas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimentacoes_pecas" (
    "id" TEXT NOT NULL,
    "pecaId" TEXT NOT NULL,
    "dataMovimentacao" TIMESTAMP(3) NOT NULL,
    "lojaRequisitante" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "numeroChamado" TEXT,
    "status" "StatusMovimentacao" NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimentacoes_pecas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saidas_pecas" (
    "id" TEXT NOT NULL,
    "pecaId" TEXT NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "destino" TEXT NOT NULL,
    "nomeRetirou" TEXT NOT NULL,
    "empresa" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saidas_pecas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklists_equipamento" (
    "id" TEXT NOT NULL,
    "semana" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "regiao" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "criadoPorId" TEXT NOT NULL,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "checklists_equipamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_equipamento_itens" (
    "id" TEXT NOT NULL,
    "checklistId" TEXT NOT NULL,
    "tipoEquipamento" "TipoEquipamento",
    "nomeEquipamento" TEXT,
    "operacional" BOOLEAN NOT NULL DEFAULT true,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "quantidadeQuebrada" INTEGER NOT NULL DEFAULT 0,
    "numeroSerie" TEXT,
    "numeroChamado" TEXT,
    "descricaoProblema" TEXT,
    "valor" DECIMAL(12,2),
    "ativoId" TEXT,

    CONSTRAINT "checklist_equipamento_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklists_carrinho" (
    "id" TEXT NOT NULL,
    "semana" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "regiao" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "criadoPorId" TEXT NOT NULL,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "checklists_carrinho_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_carrinho_itens" (
    "id" TEXT NOT NULL,
    "checklistId" TEXT NOT NULL,
    "tipoCarrinho" "TipoCarrinho" NOT NULL,
    "total" INTEGER NOT NULL DEFAULT 0,
    "quebrados" INTEGER NOT NULL DEFAULT 0,
    "numeroChamado" TEXT,
    "descricaoProblema" TEXT,

    CONSTRAINT "checklist_carrinho_itens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "frota_carrinhos" (
    "id" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "tipoCarrinho" "TipoCarrinho" NOT NULL,
    "total" INTEGER NOT NULL DEFAULT 0,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "frota_carrinhos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ativos_loja" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "tipo" TEXT,
    "fabricante" TEXT,
    "modelo" TEXT,
    "numeroSerie" TEXT,
    "patrimonio" TEXT,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'ATIVO',
    "localizacao" TEXT,
    "observacoes" TEXT,
    "regiao" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "criadoPorId" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "ultimaPreventiva" TIMESTAMP(3),
    "proximaPreventiva" TIMESTAMP(3),
    "ultimaTrocaBateria" TIMESTAMP(3),
    "proximaTrocaBateria" TIMESTAMP(3),
    "intervaloPreventiva" INTEGER,
    "dadosTecnicos" JSONB,
    "valorSubstituicao" DECIMAL(12,2),

    CONSTRAINT "ativos_loja_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_falha_ativos" (
    "id" TEXT NOT NULL,
    "ativoId" TEXT NOT NULL,
    "dataDeteccao" TIMESTAMP(3) NOT NULL,
    "dataResolucao" TIMESTAMP(3),
    "origemResolucao" TEXT,
    "descricao" TEXT NOT NULL,
    "reincidencia" BOOLEAN NOT NULL DEFAULT false,
    "horasParada" DOUBLE PRECISION,
    "chamadoId" TEXT,
    "resolvidoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registros_falha_ativos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklists_rotina_infra" (
    "id" TEXT NOT NULL,
    "tipo" "TipoRotinaInfra" NOT NULL,
    "regiao" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "semana" INTEGER,
    "mes" INTEGER NOT NULL,
    "ano" INTEGER NOT NULL,
    "conforme" BOOLEAN NOT NULL,
    "descricao" TEXT,
    "preenchidoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "preenchidoComAtraso" BOOLEAN NOT NULL DEFAULT false,
    "dataLimite" TIMESTAMP(3) NOT NULL,
    "criadoPorId" TEXT NOT NULL,
    "ativoId" TEXT,

    CONSTRAINT "checklists_rotina_infra_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lojas_numero_key" ON "lojas"("numero");

-- CreateIndex
CREATE INDEX "lojas_regiao_ativo_idx" ON "lojas"("regiao", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "refresh_tokens"("token");

-- CreateIndex
CREATE INDEX "refresh_tokens_usuarioId_idx" ON "refresh_tokens"("usuarioId");

-- CreateIndex
CREATE INDEX "refresh_tokens_expiresAt_revogado_idx" ON "refresh_tokens"("expiresAt", "revogado");

-- CreateIndex
CREATE UNIQUE INDEX "sessoes_sessionId_key" ON "sessoes"("sessionId");

-- CreateIndex
CREATE INDEX "sessoes_usuarioId_idx" ON "sessoes"("usuarioId");

-- CreateIndex
CREATE INDEX "sessoes_expiresAt_ativo_idx" ON "sessoes"("expiresAt", "ativo");

-- CreateIndex
CREATE INDEX "tarefas_atribuidoParaId_idx" ON "tarefas"("atribuidoParaId");

-- CreateIndex
CREATE INDEX "tarefas_regiao_status_idx" ON "tarefas"("regiao", "status");

-- CreateIndex
CREATE INDEX "tarefas_criadoEm_idx" ON "tarefas"("criadoEm");

-- CreateIndex
CREATE INDEX "notificacoes_usuarioId_lida_idx" ON "notificacoes"("usuarioId", "lida");

-- CreateIndex
CREATE INDEX "logs_auditoria_modulo_idx" ON "logs_auditoria"("modulo");

-- CreateIndex
CREATE INDEX "logs_auditoria_criadoEm_idx" ON "logs_auditoria"("criadoEm");

-- CreateIndex
CREATE INDEX "controle_chamados_regiao_dataAbertura_idx" ON "controle_chamados"("regiao", "dataAbertura");

-- CreateIndex
CREATE INDEX "controle_chamados_unidade_dataAbertura_idx" ON "controle_chamados"("unidade", "dataAbertura");

-- CreateIndex
CREATE INDEX "controle_chamados_status_idx" ON "controle_chamados"("status");

-- CreateIndex
CREATE INDEX "controle_chamados_segmento_idx" ON "controle_chamados"("segmento");

-- CreateIndex
CREATE INDEX "controle_chamados_ativoId_idx" ON "controle_chamados"("ativoId");

-- CreateIndex
CREATE UNIQUE INDEX "fornecedores_cnpj_key" ON "fornecedores"("cnpj");

-- CreateIndex
CREATE INDEX "fornecedores_regiao_ativo_idx" ON "fornecedores"("regiao", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "metas_orcamentarias_regiao_unidade_ano_mes_key" ON "metas_orcamentarias"("regiao", "unidade", "ano", "mes");

-- CreateIndex
CREATE INDEX "entradas_pecas_pecaId_dataEntrada_idx" ON "entradas_pecas"("pecaId", "dataEntrada");

-- CreateIndex
CREATE INDEX "movimentacoes_pecas_pecaId_status_idx" ON "movimentacoes_pecas"("pecaId", "status");

-- CreateIndex
CREATE INDEX "saidas_pecas_pecaId_idx" ON "saidas_pecas"("pecaId");

-- CreateIndex
CREATE INDEX "checklists_equipamento_regiao_ano_idx" ON "checklists_equipamento"("regiao", "ano");

-- CreateIndex
CREATE UNIQUE INDEX "checklists_equipamento_semana_ano_unidade_key" ON "checklists_equipamento"("semana", "ano", "unidade");

-- CreateIndex
CREATE INDEX "checklists_carrinho_regiao_ano_idx" ON "checklists_carrinho"("regiao", "ano");

-- CreateIndex
CREATE UNIQUE INDEX "checklists_carrinho_semana_ano_unidade_key" ON "checklists_carrinho"("semana", "ano", "unidade");

-- CreateIndex
CREATE UNIQUE INDEX "frota_carrinhos_unidade_tipoCarrinho_key" ON "frota_carrinhos"("unidade", "tipoCarrinho");

-- CreateIndex
CREATE INDEX "ativos_loja_regiao_idx" ON "ativos_loja"("regiao");

-- CreateIndex
CREATE INDEX "ativos_loja_unidade_idx" ON "ativos_loja"("unidade");

-- CreateIndex
CREATE INDEX "ativos_loja_categoria_idx" ON "ativos_loja"("categoria");

-- CreateIndex
CREATE INDEX "ativos_loja_status_idx" ON "ativos_loja"("status");

-- CreateIndex
CREATE INDEX "ativos_loja_ativo_idx" ON "ativos_loja"("ativo");

-- CreateIndex
CREATE INDEX "registros_falha_ativos_ativoId_dataDeteccao_idx" ON "registros_falha_ativos"("ativoId", "dataDeteccao");

-- CreateIndex
CREATE INDEX "registros_falha_ativos_ativoId_dataResolucao_idx" ON "registros_falha_ativos"("ativoId", "dataResolucao");

-- CreateIndex
CREATE INDEX "checklists_rotina_infra_unidade_mes_ano_idx" ON "checklists_rotina_infra"("unidade", "mes", "ano");

-- CreateIndex
CREATE INDEX "checklists_rotina_infra_regiao_mes_ano_idx" ON "checklists_rotina_infra"("regiao", "mes", "ano");

-- CreateIndex
CREATE INDEX "checklists_rotina_infra_tipo_mes_ano_idx" ON "checklists_rotina_infra"("tipo", "mes", "ano");

-- CreateIndex
CREATE UNIQUE INDEX "checklists_rotina_infra_tipo_unidade_semana_mes_ano_key" ON "checklists_rotina_infra"("tipo", "unidade", "semana", "mes", "ano");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "lojas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas" ADD CONSTRAINT "tarefas_atribuidoParaId_fkey" FOREIGN KEY ("atribuidoParaId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tarefas" ADD CONSTRAINT "tarefas_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_tarefaId_fkey" FOREIGN KEY ("tarefaId") REFERENCES "tarefas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificacoes" ADD CONSTRAINT "notificacoes_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logs_auditoria" ADD CONSTRAINT "logs_auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "controle_chamados" ADD CONSTRAINT "controle_chamados_ativoId_fkey" FOREIGN KEY ("ativoId") REFERENCES "ativos_loja"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entradas_pecas" ADD CONSTRAINT "entradas_pecas_pecaId_fkey" FOREIGN KEY ("pecaId") REFERENCES "pecas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacoes_pecas" ADD CONSTRAINT "movimentacoes_pecas_pecaId_fkey" FOREIGN KEY ("pecaId") REFERENCES "pecas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saidas_pecas" ADD CONSTRAINT "saidas_pecas_pecaId_fkey" FOREIGN KEY ("pecaId") REFERENCES "pecas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklists_equipamento" ADD CONSTRAINT "checklists_equipamento_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_equipamento_itens" ADD CONSTRAINT "checklist_equipamento_itens_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "checklists_equipamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_equipamento_itens" ADD CONSTRAINT "checklist_equipamento_itens_ativoId_fkey" FOREIGN KEY ("ativoId") REFERENCES "ativos_loja"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklists_carrinho" ADD CONSTRAINT "checklists_carrinho_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_carrinho_itens" ADD CONSTRAINT "checklist_carrinho_itens_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "checklists_carrinho"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ativos_loja" ADD CONSTRAINT "ativos_loja_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_falha_ativos" ADD CONSTRAINT "registros_falha_ativos_ativoId_fkey" FOREIGN KEY ("ativoId") REFERENCES "ativos_loja"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_falha_ativos" ADD CONSTRAINT "registros_falha_ativos_resolvidoPorId_fkey" FOREIGN KEY ("resolvidoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklists_rotina_infra" ADD CONSTRAINT "checklists_rotina_infra_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

