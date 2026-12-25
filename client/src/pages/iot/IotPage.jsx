import { useState } from 'react';
import { Cpu, Lightbulb } from 'lucide-react';
import IluminacaoPanel from './IluminacaoPanel';

const MODULOS_IOT = [
  {
    id: 'iluminacao',
    nome: 'Iluminação',
    descricao: 'Controle e monitoramento de circuitos por setor',
    icon: Lightbulb,
  },
];

export default function IotPage() {
  // Se houver apenas um módulo cadastrado, já abre selecionado automaticamente.
  const [moduloAtivo, setModuloAtivo] = useState(() =>
    MODULOS_IOT.length === 1 ? MODULOS_IOT[0].id : null
  );

  const moduloSelecionado = MODULOS_IOT.find((m) => m.id === moduloAtivo) || null;

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Cabeçalho e seletor de módulos IoT */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center w-9 h-9 rounded-lg"
            style={{ background: 'rgba(14,165,233,0.12)', color: 'var(--color-brand-400)' }}
          >
            <Cpu size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.2 }}>
              Plataforma IoT
            </h1>
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
              Selecione o módulo IoT operacional da unidade
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {MODULOS_IOT.map((modulo) => {
            const Icon = modulo.icon;
            const ativo = modulo.id === moduloAtivo;

            return (
              <button
                key={modulo.id}
                type="button"
                onClick={() => setModuloAtivo(modulo.id)}
                className={`btn ${ativo ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                title={modulo.descricao}
              >
                <Icon size={15} />
                <span>{modulo.nome}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo do módulo selecionado */}
      {!moduloSelecionado ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULOS_IOT.map((modulo) => {
            const Icon = modulo.icon;
            return (
              <button
                key={modulo.id}
                type="button"
                onClick={() => setModuloAtivo(modulo.id)}
                className="card hover-scale pointer text-left flex items-start gap-3"
              >
                <div
                  className="flex items-center justify-center w-10 h-10 rounded-lg shrink-0"
                  style={{ background: 'rgba(14,165,233,0.12)', color: 'var(--color-brand-400)' }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{modulo.nome}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                    {modulo.descricao}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : moduloSelecionado.id === 'iluminacao' ? (
        <IluminacaoPanel />
      ) : null}
    </div>
  );
}
