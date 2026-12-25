-- Segmentos de peças dos equipamentos com contrato de manutenção
-- e segmento próprio para chiller.
ALTER TYPE "SegmentoChamado" ADD VALUE IF NOT EXISTS 'AR_CONDICIONADO_PECAS';
ALTER TYPE "SegmentoChamado" ADD VALUE IF NOT EXISTS 'CHILLER';
ALTER TYPE "SegmentoChamado" ADD VALUE IF NOT EXISTS 'CHILLER_PECAS';
ALTER TYPE "SegmentoChamado" ADD VALUE IF NOT EXISTS 'GERADOR_PECAS';
ALTER TYPE "SegmentoChamado" ADD VALUE IF NOT EXISTS 'ELEVADORES_PECAS';
ALTER TYPE "SegmentoChamado" ADD VALUE IF NOT EXISTS 'TRATAMENTO_AGUA_PECAS';
