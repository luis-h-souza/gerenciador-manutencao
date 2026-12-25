import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  AlertTriangle,
  Check,
  Copy,
  History,
  KeyRound,
  Lightbulb,
  Loader2,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Store,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { iotService } from '../../services';

const ROLES_PROVISIONAMENTO = ['ADMINISTRADOR', 'DIRETOR', 'GERENTE', 'COORDENADOR'];

const STATUS_BADGE = {
  PROVISIONING: { label: 'Provisionando', cls: 'badge-warning' },
  ACTIVE: { label: 'Ativo', cls: 'badge-success' },
  DISABLED: { label: 'Desativado', cls: 'badge-danger' },
};

const COMMAND_STATUS_LABEL = {
  QUEUED: { label: 'Na fila', cls: 'badge-info' },
  DELIVERED: { label: 'Entregue ao ESP32', cls: 'badge-brand' },
  ACKNOWLEDGED: { label: 'Confirmado', cls: 'badge-brand' },
  SUCCEEDED: { label: 'Executado', cls: 'badge-success' },
  FAILED: { label: 'Falhou', cls: 'badge-danger' },
  EXPIRED: { label: 'Expirado', cls: 'badge-neutral' },
};

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;
}

function formatDateTime(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('pt-BR');
}

/* ── Modal Criar Setor ─────────────────────────────────────────────────── */
function SetorModal({ lojaId, setores, onClose }) {
  const qc = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const mutation = useMutation({
    mutationFn: (data) =>
      iotService.criarSetor(lojaId, {
        name: data.name,
        ...(data.description ? { description: data.description } : {}),
        ...(data.parentId ? { parentId: data.parentId } : {}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['iot-resumo', lojaId] });
      toast.success('Setor criado!');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Erro ao criar setor')),
  });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-fade-in">
        <div className="flex items-center justify-between mb-5">
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Novo Setor IoT</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-4">
          <div>
            <label className="label">Nome do Setor *</label>
            <input
              className="input"
              placeholder="ex: Salão de Vendas, Açougue"
              {...register('name', { required: 'Obrigatório' })}
            />
            {errors.name && <p className="field-error">{errors.name.message}</p>}
          </div>

          {setores.length > 0 && (
            <div>
              <label className="label">Setor Pai (opcional)</label>
              <select className="select" {...register('parentId')}>
                <option value="">Nenhum (setor raiz)</option>
                {setores.map((setor) => (
                  <option key={setor.id} value={setor.id}>
                    {setor.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="label">Descrição (opcional)</label>
            <input
              className="input"
              placeholder="ex: Circuito principal de luminárias"
              {...register('description')}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 size={16} className="animate-spin" />}
              Criar Setor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Modal Criar Dispositivo ───────────────────────────────────────────── */
function DispositivoModal({ lojaId, setores, onClose }) {
  const qc = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { sectorId: setores[0]?.id || '' },
  });

  const mutation = useMutation({
    mutationFn: (data) =>
      iotService.criarDispositivo(lojaId, {
        deviceUid: data.deviceUid,
        name: data.name,
        function: 'LIGHTING',
        sectorId: data.sectorId,
        ...(data.firmwareVersion ? { firmwareVersion: data.firmwareVersion } : {}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['iot-resumo', lojaId] });
      toast.success('Dispositivo cadastrado em PROVISIONING!');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Erro ao cadastrar dispositivo')),
  });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-fade-in">
        <div className="flex items-center justify-between mb-5">
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Novo Controlador ESP32</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-4">
          <div>
            <label className="label">Setor *</label>
            <select className="select" {...register('sectorId', { required: 'Obrigatório' })}>
              {setores.map((setor) => (
                <option key={setor.id} value={setor.id}>
                  {setor.name}
                </option>
              ))}
            </select>
            {errors.sectorId && <p className="field-error">{errors.sectorId.message}</p>}
          </div>

          <div>
            <label className="label">Identificador Único (deviceUid) *</label>
            <input
              className="input"
              placeholder="ex: esp32-limeira-001"
              {...register('deviceUid', { required: 'Obrigatório' })}
            />
            {errors.deviceUid && <p className="field-error">{errors.deviceUid.message}</p>}
          </div>

          <div>
            <label className="label">Nome *</label>
            <input
              className="input"
              placeholder="ex: Relé Iluminação Salão"
              {...register('name', { required: 'Obrigatório' })}
            />
            {errors.name && <p className="field-error">{errors.name.message}</p>}
          </div>

          <div>
            <label className="label">Versão de Firmware (opcional)</label>
            <input className="input" placeholder="ex: 1.0.0" {...register('firmwareVersion')} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 size={16} className="animate-spin" />}
              Cadastrar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Modal Exibição Única do Token de Enrollment ───────────────────────── */
function EnrollmentTokenModal({ data, onClose }) {
  const [copiado, setCopiado] = useState(false);

  const copiarToken = async () => {
    try {
      await navigator.clipboard.writeText(data.enrollmentToken);
      setCopiado(true);
      toast.success('Token copiado!');
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error('Não foi possível copiar automaticamente.');
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Token de Enrollment Emitido</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        <div
          className="rounded-lg p-3 mb-4 flex items-start gap-2.5"
          style={{
            background: 'rgba(245,158,11,0.12)',
            border: '1px solid rgba(245,158,11,0.35)',
            fontSize: '0.8125rem',
          }}
        >
          <AlertTriangle size={16} style={{ color: 'var(--color-warning)', flexShrink: 0, marginTop: 2 }} />
          <div>
            Este token é exibido <strong>uma única vez</strong> e não pode ser recuperado depois. Grave no ESP32 via serial durante a instalação. Validade até{' '}
            <strong>{formatDateTime(data.expiresAt)}</strong>.
          </div>
        </div>

        <label className="label">Token de Enrollment</label>
        <div className="flex gap-2 mb-4">
          <input
            className="input"
            readOnly
            value={data.enrollmentToken}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={copiarToken}>
            {copiado ? <Check size={15} /> : <Copy size={15} />}
            {copiado ? 'Copiado' : 'Copiar'}
          </button>
        </div>

        <div className="flex justify-end">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Modal Eventos do Dispositivo ──────────────────────────────────────── */
function EventosModal({ device, onClose }) {
  const { data: eventos = [], isLoading } = useQuery({
    queryKey: ['iot-eventos', device.id],
    queryFn: () => iotService.listarEventos(device.id, { limit: 20 }).then((r) => r.data),
  });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-fade-in" style={{ maxWidth: '680px' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Eventos — {device.name}</h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              {device.deviceUid} (ordenado pelo recebimento na API)
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={22} className="animate-spin" style={{ color: 'var(--color-brand-400)' }} />
          </div>
        ) : eventos.length === 0 ? (
          <p className="py-6 text-center" style={{ color: 'var(--color-text-secondary)' }}>
            Nenhum evento recebido deste dispositivo ainda.
          </p>
        ) : (
          <div className="table-container" style={{ maxHeight: '380px', overflowY: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Payload</th>
                  <th>Recebido em</th>
                </tr>
              </thead>
              <tbody>
                {eventos.map((evt) => (
                  <tr key={evt.id}>
                    <td>
                      <span className="badge badge-info">{evt.eventType}</span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                      {evt.payload ? JSON.stringify(evt.payload) : '—'}
                    </td>
                    <td style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                      {formatDateTime(evt.receivedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Modal Revogar Credencial ──────────────────────────────────────────── */
function RevogarCredencialModal({ device, lojaId, onClose }) {
  const qc = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const mutation = useMutation({
    mutationFn: (data) =>
      iotService.revogarCredencial(device.id, data.credentialId.trim(), {
        ...(data.reasonCode ? { reasonCode: data.reasonCode.trim() } : {}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['iot-resumo', lojaId] });
      toast.success('Credencial revogada de forma irreversível.');
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Erro ao revogar credencial')),
  });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Revogar Credencial — {device.name}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        <p className="mb-4" style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
          A revogação bloqueia imediatamente o dispositivo com essa credencial e exige novo enrollment.
        </p>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="flex flex-col gap-4">
          <div>
            <label className="label">UUID da Credencial *</label>
            <input
              className="input"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              {...register('credentialId', { required: 'Obrigatório' })}
            />
            {errors.credentialId && <p className="field-error">{errors.credentialId.message}</p>}
          </div>
          <div>
            <label className="label">Motivo (opcional)</label>
            <input
              className="input"
              placeholder="ex: HARDWARE_REPLACED"
              {...register('reasonCode')}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-danger" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 size={16} className="animate-spin" />}
              Revogar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Rastreador de Comando Ativo ───────────────────────────────────────── */
function ComandoStatusTracker({ deviceId, command, onTerminal }) {
  const { data: comandoAtual = command } = useQuery({
    queryKey: ['iot-comando', deviceId, command.id],
    queryFn: () => iotService.consultarComando(deviceId, command.id).then((r) => r.data),
    initialData: command,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status || ['SUCCEEDED', 'FAILED', 'EXPIRED'].includes(status)) {
        return false;
      }
      return 2000;
    },
  });

  useEffect(() => {
    if (['SUCCEEDED', 'FAILED', 'EXPIRED'].includes(comandoAtual?.status)) {
      onTerminal(comandoAtual);
    }
  }, [comandoAtual, onTerminal]);

  const badge = COMMAND_STATUS_LABEL[comandoAtual?.status] || {
    label: comandoAtual?.status || 'Desconhecido',
    cls: 'badge-neutral',
  };

  return (
    <div
      className="rounded-lg px-3 py-2 flex items-center justify-between gap-2"
      style={{
        background: 'var(--color-surface-700)',
        border: '1px solid var(--color-border)',
        fontSize: '0.75rem',
      }}
    >
      <span>
        Último comando ({comandoAtual?.payload?.state}): <strong>{badge.label}</strong>
      </span>
      <span className={`badge ${badge.cls}`}>{comandoAtual?.status}</span>
    </div>
  );
}

/* ── Card do Dispositivo ───────────────────────────────────────────────── */
function DeviceCard({
  device,
  lojaId,
  podeProvisionar,
  onEnrollmentIssued,
  onVerEventos,
  onRevogarCredencial,
}) {
  const qc = useQueryClient();
  const [comandoAtivo, setComandoAtivo] = useState(null);

  const enviarComandoMutation = useMutation({
    mutationFn: (state) =>
      iotService.enviarComando(device.id, {
        state,
        idempotencyKey: crypto.randomUUID(),
      }),
    onSuccess: (res) => {
      setComandoAtivo(res.data);
      toast.success(`Comando ${res.data?.payload?.state} enfileirado.`);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Erro ao enviar comando')),
  });

  const ativarMutation = useMutation({
    mutationFn: () => iotService.ativarDispositivo(device.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['iot-resumo', lojaId] });
      toast.success('Dispositivo ativado!');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Erro ao ativar dispositivo')),
  });

  const desativarMutation = useMutation({
    mutationFn: () => iotService.desativarDispositivo(device.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['iot-resumo', lojaId] });
      toast.success('Dispositivo desativado.');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Erro ao desativar dispositivo')),
  });

  const enrollmentMutation = useMutation({
    mutationFn: () => iotService.emitirEnrollment(device.id),
    onSuccess: (res) => onEnrollmentIssued(res.data),
    onError: (err) => toast.error(getErrorMessage(err, 'Erro ao emitir enrollment')),
  });

  const statusInfo = STATUS_BADGE[device.status] || { label: device.status, cls: 'badge-neutral' };
  const isAtivo = device.status === 'ACTIVE';
  const estadoReportado = device.ultimoEstadoReportado?.state;

  return (
    <div
      className="card flex flex-col gap-3"
      style={{ background: 'var(--color-surface-800)' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Lightbulb
              size={16}
              style={{
                color:
                  estadoReportado === 'ON'
                    ? 'var(--color-warning)'
                    : 'var(--color-text-muted)',
              }}
            />
            <span style={{ fontWeight: 700, fontSize: '0.9375rem' }}>{device.name}</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>
            {device.deviceUid}
            {device.firmwareVersion ? ` • fw ${device.firmwareVersion}` : ''}
          </div>
        </div>

        <span className={`badge ${statusInfo.cls}`}>{statusInfo.label}</span>
      </div>

      {/* Conectividade e estado reportado */}
      <div
        className="grid grid-cols-2 gap-2 rounded-lg p-2.5"
        style={{ background: 'var(--color-surface-700)', fontSize: '0.75rem' }}
      >
        <div className="flex items-center gap-1.5">
          {device.onlineEstimado ? (
            <Wifi size={14} style={{ color: 'var(--color-success)' }} />
          ) : (
            <WifiOff size={14} style={{ color: 'var(--color-text-muted)' }} />
          )}
          <div>
            <div style={{ color: 'var(--color-text-muted)' }}>Contato</div>
            <div style={{ fontWeight: 600 }}>
              {device.onlineEstimado ? 'Recente' : 'Sem sinal recente'}
            </div>
          </div>
        </div>

        <div>
          <div style={{ color: 'var(--color-text-muted)' }}>Estado reportado</div>
          <div style={{ fontWeight: 600 }}>
            {estadoReportado === 'ON'
              ? 'Ligado (ON)'
              : estadoReportado === 'OFF'
                ? 'Desligado (OFF)'
                : 'Sem reporte'}
          </div>
        </div>

        <div className="col-span-2" style={{ color: 'var(--color-text-muted)' }}>
          Último visto: {formatDateTime(device.lastSeenAt)}
        </div>
      </div>

      {/* Comandos ON / OFF explícitos */}
      <div className="flex gap-2">
        <button
          type="button"
          className="btn btn-primary btn-sm flex-1"
          disabled={!isAtivo || enviarComandoMutation.isPending}
          onClick={() => enviarComandoMutation.mutate('ON')}
        >
          <Power size={14} />
          Ligar
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm flex-1"
          disabled={!isAtivo || enviarComandoMutation.isPending}
          onClick={() => enviarComandoMutation.mutate('OFF')}
        >
          <PowerOff size={14} />
          Desligar
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onVerEventos(device)}
          title="Ver eventos recentes"
        >
          <History size={14} />
        </button>
      </div>

      {comandoAtivo && (
        <ComandoStatusTracker
          deviceId={device.id}
          command={comandoAtivo}
          onTerminal={() => qc.invalidateQueries({ queryKey: ['iot-resumo', lojaId] })}
        />
      )}

      {/* Ações de provisionamento e ciclo de vida */}
      {podeProvisionar && (
        <div
          className="flex flex-wrap gap-1.5 pt-2"
          style={{ borderTop: '1px solid var(--color-border)' }}
        >
          {device.status === 'PROVISIONING' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={enrollmentMutation.isPending}
              onClick={() => enrollmentMutation.mutate()}
            >
              <KeyRound size={13} />
              Emitir Enrollment
            </button>
          )}
          {device.status !== 'ACTIVE' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={ativarMutation.isPending}
              onClick={() => ativarMutation.mutate()}
            >
              <ShieldCheck size={13} />
              Ativar
            </button>
          )}
          {device.status === 'ACTIVE' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={desativarMutation.isPending}
              onClick={() => desativarMutation.mutate()}
            >
              <ShieldOff size={13} />
              Desativar
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--color-danger)' }}
            onClick={() => onRevogarCredencial(device)}
          >
            Revogar Credencial
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Painel Principal de Iluminação ────────────────────────────────────── */
export default function IluminacaoPanel() {
  const { usuario } = useAuth();
  const qc = useQueryClient();
  const podeProvisionar = ROLES_PROVISIONAMENTO.includes(usuario?.role);

  const [lojaSelecionadaId, setLojaSelecionadaId] = useState('');
  const [modalSetor, setModalSetor] = useState(false);
  const [modalDispositivo, setModalDispositivo] = useState(false);
  const [enrollmentEmitido, setEnrollmentEmitido] = useState(null);
  const [deviceEventos, setDeviceEventos] = useState(null);
  const [deviceRevogar, setDeviceRevogar] = useState(null);

  const {
    data: lojas = [],
    isLoading: carregandoLojas,
    error: erroLojas,
  } = useQuery({
    queryKey: ['iot-lojas'],
    queryFn: () => iotService.listarLojas().then((r) => r.data),
  });

  useEffect(() => {
    if (!lojaSelecionadaId && lojas.length > 0) {
      setLojaSelecionadaId(lojas[0].lojaId);
    }
  }, [lojas, lojaSelecionadaId]);

  const {
    data: resumo,
    isLoading: carregandoResumo,
    isFetching: atualizandoResumo,
    error: erroResumo,
  } = useQuery({
    queryKey: ['iot-resumo', lojaSelecionadaId],
    queryFn: () => iotService.resumoLoja(lojaSelecionadaId).then((r) => r.data),
    enabled: Boolean(lojaSelecionadaId),
    refetchInterval: 15_000,
  });

  if (carregandoLojas) {
    return (
      <div className="card flex items-center justify-center py-12">
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--color-brand-400)' }} />
      </div>
    );
  }

  if (erroLojas) {
    return (
      <div className="card flex items-center gap-3" style={{ color: 'var(--color-danger)' }}>
        <AlertTriangle size={20} />
        <span>{getErrorMessage(erroLojas, 'Não foi possível carregar as lojas habilitadas na IoT API.')}</span>
      </div>
    );
  }

  if (lojas.length === 0) {
    return (
      <div className="card flex flex-col items-center justify-center py-12 text-center gap-2">
        <Store size={28} style={{ color: 'var(--color-text-muted)' }} />
        <div style={{ fontWeight: 600 }}>Nenhuma loja habilitada para IoT no seu escopo</div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', maxWidth: '460px' }}>
          Apenas unidades autorizadas na IoT Platform API (atualmente piloto por loja) são listadas aqui.
        </p>
      </div>
    );
  }

  const setores = resumo?.setores || [];

  return (
    <div className="flex flex-col gap-4">
      {/* Barra da loja + ações de provisionamento */}
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Store size={16} style={{ color: 'var(--color-brand-400)' }} />
            <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Unidade:</span>
          </div>
          {lojas.length === 1 ? (
            <span className="badge badge-brand">
              Loja {lojas[0].numero} — {lojas[0].nome} ({lojas[0].regiao})
            </span>
          ) : (
            <select
              className="select"
              style={{ width: 'auto', minWidth: '240px' }}
              value={lojaSelecionadaId}
              onChange={(e) => setLojaSelecionadaId(e.target.value)}
            >
              {lojas.map((l) => (
                <option key={l.lojaId} value={l.lojaId}>
                  Loja {l.numero} — {l.nome} ({l.regiao})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => qc.invalidateQueries({ queryKey: ['iot-resumo', lojaSelecionadaId] })}
            disabled={atualizandoResumo}
          >
            <RefreshCw size={14} className={atualizandoResumo ? 'animate-spin' : ''} />
            Atualizar
          </button>

          {podeProvisionar && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setModalSetor(true)}
              >
                <Plus size={14} />
                Novo Setor
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={setores.length === 0}
                onClick={() => setModalDispositivo(true)}
                title={setores.length === 0 ? 'Cadastre um setor primeiro' : 'Cadastrar ESP32'}
              >
                <Plus size={14} />
                Novo Dispositivo
              </button>
            </>
          )}
        </div>
      </div>

      {/* Aviso de confirmação lógica vs física */}
      <div
        className="rounded-lg px-3.5 py-2.5 flex items-center gap-2.5"
        style={{
          background: 'rgba(59,130,246,0.08)',
          border: '1px solid rgba(59,130,246,0.25)',
          fontSize: '0.8125rem',
          color: 'var(--color-text-secondary)',
        }}
      >
        <AlertTriangle size={15} style={{ color: 'var(--color-info)', flexShrink: 0 }} />
        <span>
          O status <strong>Executado</strong> confirma o retorno do controlador ESP32; a comprovação física da carga acesa depende de sensor dedicado.
        </span>
      </div>

      {/* Setores e dispositivos */}
      {carregandoResumo ? (
        <div className="card flex items-center justify-center py-10">
          <Loader2 size={22} className="animate-spin" style={{ color: 'var(--color-brand-400)' }} />
        </div>
      ) : erroResumo ? (
        <div className="card flex items-center gap-2" style={{ color: 'var(--color-danger)' }}>
          <AlertTriangle size={18} />
          <span>{getErrorMessage(erroResumo, 'Erro ao carregar setores e dispositivos da loja.')}</span>
        </div>
      ) : setores.length === 0 ? (
        <div className="card text-center py-10">
          <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Nenhum setor cadastrado ainda</p>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
            {podeProvisionar
              ? 'Crie o primeiro setor da unidade para vincular os controladores ESP32.'
              : 'Solicite a um administrador, gerente ou coordenador o cadastro inicial dos setores.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {setores.map((setor) => (
            <div key={setor.id} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>{setor.name}</h2>
                  {setor.description && (
                    <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {setor.description}
                    </p>
                  )}
                </div>
                <span className="badge badge-neutral">
                  {setor.dispositivos.length}{' '}
                  {setor.dispositivos.length === 1 ? 'dispositivo' : 'dispositivos'}
                </span>
              </div>

              {setor.dispositivos.length === 0 ? (
                <div className="card" style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                  Nenhum dispositivo cadastrado neste setor.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {setor.dispositivos.map((device) => (
                    <DeviceCard
                      key={device.id}
                      device={device}
                      lojaId={lojaSelecionadaId}
                      podeProvisionar={podeProvisionar}
                      onEnrollmentIssued={setEnrollmentEmitido}
                      onVerEventos={setDeviceEventos}
                      onRevogarCredencial={setDeviceRevogar}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modais */}
      {modalSetor && (
        <SetorModal lojaId={lojaSelecionadaId} setores={setores} onClose={() => setModalSetor(false)} />
      )}
      {modalDispositivo && (
        <DispositivoModal
          lojaId={lojaSelecionadaId}
          setores={setores}
          onClose={() => setModalDispositivo(false)}
        />
      )}
      {enrollmentEmitido && (
        <EnrollmentTokenModal data={enrollmentEmitido} onClose={() => setEnrollmentEmitido(null)} />
      )}
      {deviceEventos && (
        <EventosModal device={deviceEventos} onClose={() => setDeviceEventos(null)} />
      )}
      {deviceRevogar && (
        <RevogarCredencialModal
          device={deviceRevogar}
          lojaId={lojaSelecionadaId}
          onClose={() => setDeviceRevogar(null)}
        />
      )}
    </div>
  );
}
