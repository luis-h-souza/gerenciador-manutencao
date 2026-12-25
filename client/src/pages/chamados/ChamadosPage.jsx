import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import toast from "react-hot-toast";
import * as XLSX from "xlsx";
import {
  Plus,
  X,
  Loader2,
  Pencil,
  Trash2,
  Eye,
  Search,
  MapPin,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Building2,
  ArrowLeft,
  Store,
  DollarSign,
  UserRound,
  ChevronUp,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  Factory,
  Tag,
  Activity,
  AlertTriangle,
  CircleHelp,
  Trophy,
  Sparkles,
  Download,
  FileText,
} from "lucide-react";
import InfoTooltip from "../../components/feedback/InfoTooltip";
import AnaliseIaModal from "./AnaliseIaModal";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie,
  ComposedChart,
  Line,
  CartesianGrid,
} from "recharts";
import {
  chamadosService,
  dashboardService,
  lojasService,
  usuariosService,
} from "../../services";
import { useAuth } from "../../contexts/AuthContext";

const SEGMENTOS = [
  "AR_CONDICIONADO",
  "CARRINHO_CLIENTE",
  "CARRO_PIPA",
  "LIMPEZA_ESGOTO",
  "CIVIL",
  "COZINHA_REFEITORIO",
  "ELETRICA",
  "TRANSPALETEIRA",
  "EMPILHADEIRA",
  "GERADOR",
  "HIDRAULICA",
  "LAUDOS",
  "NOBREAK",
  "MATERIAL_MANUTENCAO",
  "PINTURA",
  "REFRIGERACAO",
  "REFRIGERACAO_PECAS",
  "AR_CONDICIONADO_PECAS",
  "CHILLER",
  "CHILLER_PECAS",
  "GERADOR_PECAS",
  "ELEVADORES_PECAS",
  "TRATAMENTO_AGUA_PECAS",
  "SERRALHERIA",
  "SISTEMA_INCENDIO",
  "LOCACAO",
  "LIMPEZA",
  "TRATAMENTO_AGUA",
  "PORTA_PALETES",
  "FERRAMENTAS",
  "COMUNICACAO_VISUAL",
  "ELEVADORES",
  "ESTEIRAS",
  "TELHADO",
  "CHECKOUT",
  "VIDRACARIA",
  "FATIADORA",
  "SERRA_FITA",
  "EMBALADORA",
  "MAQUINA_VACUO",
  "LAVA_LOUCA",
  "CAFETERIA",
  "SISTEMA_SOM",
  "FRENTE_CAIXA",
  "GALERIAS",
  "FRETE",
  "OUTROS",
];
const STATUSES = [
  "AGUARDANDO_APROVACAO",
  "AGUARDANDO_OM_ENTREGA",
  "FINALIZADO",
  "ALUGUEL_OUTROS",
  "PCI",
  "LAUDOS",
];
const STATUS_LABEL = {
  AGUARDANDO_APROVACAO: "Ag. Aprovação",
  AGUARDANDO_OM_ENTREGA: "Ag. OM/Entrega",
  FINALIZADO: "Finalizado",
  ALUGUEL_OUTROS: "Aluguel/Outros",
  PCI: "Sistema de Incêndio",
  LAUDOS: "Laudos",
};
const STATUS_BADGE = {
  AGUARDANDO_APROVACAO: "badge-warning",
  AGUARDANDO_OM_ENTREGA: "badge-info",
  FINALIZADO: "badge-success",
  ALUGUEL_OUTROS: "badge-neutral",
  PCI: "badge-brand",
  LAUDOS: "badge-brand",
};
const fmt = (v) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(v || 0);
const CORES = [
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#e2670f",
  "#4d7412",
  "#ec4899",
  "#fcd34d",
  "#db2777",
  "#c9ff71",
  "#f87171",
  "#eab308",
  "#a78bfa",
];
const PARETO_SEGMENTO_GRUPOS = {
  AR_CONDICIONADO: "Refrigeração",
  AR_CONDICIONADO_PECAS: "Refrigeração",
  CHILLER: "Refrigeração",
  CHILLER_PECAS: "Refrigeração",
  REFRIGERACAO: "Refrigeração",
  REFRIGERACAO_PECAS: "Refrigeração",
  TRANSPALETEIRA: "Empilhadeira",
  EMPILHADEIRA: "Empilhadeira",
  HIDRAULICA: "Civil",
  PINTURA: "Civil",
  LIMPEZA_ESGOTO: "Civil",
  TELHADO: "Civil",
  CIVIL: "Civil",
  LAUDOS: "OPEX Manutenção",
  SISTEMA_INCENDIO: "OPEX Manutenção",
};
const formatarSegmento = (segmento) =>
  segmento
    ?.split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ") || "Diversos";
const agruparSegmentoPareto = (segmento) =>
  PARETO_SEGMENTO_GRUPOS[segmento] || formatarSegmento(segmento);

const TooltipCustom = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "var(--color-surface-700)",
        border: "1px solid var(--color-border)",
        borderRadius: "10px",
        padding: "12px 14px",
        fontSize: "0.75rem",
        lineHeight: 1.5,
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.3)",
      }}
    >
      <p
        style={{
          color: "var(--color-text-secondary)",
          marginBottom: "4px",
          fontWeight: 700,
        }}
      >
        {label}
      </p>
      {payload.map((p, i) => {
        const isCurrency =
          p.dataKey?.toLowerCase().includes("valor") ||
          p.name?.toLowerCase().includes("custo") ||
          p.name?.toLowerCase().includes("valor") ||
          p.name?.includes("R$") ||
          p.dataKey === "total";
        const isPercent =
          p.name?.toLowerCase().includes("%") ||
          p.name?.toLowerCase().includes("acumulada") ||
          p.dataKey === "acumulado";

        // Cores fixas: Azul para custo, Vermelho para acumulado
        const itemColor = isCurrency
          ? "var(--color-brand-500)"
          : isPercent
            ? "var(--color-danger)"
            : p.color;

        return (
          <p
            key={i}
            style={{
              color: itemColor,
              fontWeight: 600,
              display: "flex",
              justifyContent: "space-between",
              gap: "16px",
            }}
          >
            <span>{p.name}:</span>
            <span>
              {isCurrency
                ? fmt(p.value)
                : isPercent
                  ? `${Number(p.value).toFixed(1)}%`
                  : p.value}
            </span>
          </p>
        );
      })}
    </div>
  );
};

// ─── Componente de Exportação ──────────────────────────────────────────────
function ExportarChamados({ chamados = [], mes, ano }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setAberto(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const STATUS_LABEL_EXP = {
    AGUARDANDO_APROVACAO: "Ag. Aprovação",
    AGUARDANDO_OM_ENTREGA: "Ag. OM/Entrega",
    FINALIZADO: "Finalizado",
    ALUGUEL_OUTROS: "Aluguel/Outros",
    PCI: "Sistema de Incêndio",
    LAUDOS: "Laudos",
  };

  const formatData = (val) => {
    if (!val) return "";
    try {
      return format(new Date(val), "dd/MM/yyyy");
    } catch {
      return val;
    }
  };

  const formatValor = (val) => {
    if (val === null || val === undefined || val === "") return "";
    return parseFloat(val).toFixed(2).replace(".", ",");
  };

  const cabecalho = [
    "Abertura",
    "Solicitação",
    "Chamado",
    "Segmento",
    "Empresa",
    "Descrição",
    "Orçamento",
    "OM",
    "Mau Uso",
    "Aprovação",
    "Finalização",
    "Valor (R$)",
    "Status",
    "Região",
    "Unidade",
  ];

  const linhas = chamados.map((c) => [
    formatData(c.dataAbertura),
    c.solicitacao || "",
    c.numeroChamado || "",
    c.segmento
      ? c.segmento
          .split("_")
          .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
          .join(" ")
      : "",
    c.empresa || "",
    c.descricao || "",
    c.numeroOrcamento || "",
    c.numeroOM || "",
    c.mauUso ? "Sim" : "Não",
    formatData(c.dataAprovacao),
    formatData(c.dataResolucao),
    formatValor(c.valor),
    STATUS_LABEL_EXP[c.status] || c.status || "",
    c.regiao || "",
    c.unidade || "",
  ]);

  const nomeArquivo = `chamados_${mes ? String(mes).padStart(2, "0") : ""}${ano ? `_${ano}` : ""}`;

  const exportarCSV = () => {
    const bom = "\uFEFF"; // BOM para UTF-8 — abre corretamente no Excel
    const conteudo =
      bom +
      [cabecalho, ...linhas]
        .map((row) =>
          row
            .map((cel) => {
              const s = String(cel ?? "").replace(/"/g, '""');
              return /[,;\n"]/.test(s) ? `"${s}"` : s;
            })
            .join(";"),
        )
        .join("\r\n");

    const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${nomeArquivo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setAberto(false);
    toast.success("CSV exportado com sucesso!");
  };

  const exportarExcel = () => {
    try {
      const linhasExcel = chamados.map((c) => [
        formatData(c.dataAbertura),
        c.solicitacao || "",
        c.numeroChamado || "",
        c.segmento
          ? c.segmento
              .split("_")
              .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
              .join(" ")
          : "",
        c.empresa || "",
        c.descricao || "",
        c.numeroOrcamento || "",
        c.numeroOM || "",
        c.mauUso ? "Sim" : "Não",
        formatData(c.dataAprovacao),
        formatData(c.dataResolucao),
        c.valor !== null && c.valor !== undefined && c.valor !== "" ? Number(c.valor) : "",
        STATUS_LABEL_EXP[c.status] || c.status || "",
        c.regiao || "",
        c.unidade || "",
      ]);

      const ws = XLSX.utils.aoa_to_sheet([cabecalho, ...linhasExcel]);

      // Auto-ajustar largura das colunas
      const colWidths = cabecalho.map((col, i) => {
        let maxLen = col.length;
        linhasExcel.forEach((row) => {
          const val = row[i] !== null && row[i] !== undefined ? String(row[i]) : "";
          if (val.length > maxLen) maxLen = val.length;
        });
        return { wch: Math.min(Math.max(maxLen + 3, 10), 50) };
      });
      ws["!cols"] = colWidths;

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Chamados");

      XLSX.writeFile(wb, `${nomeArquivo}.xlsx`);
      setAberto(false);
      toast.success("Planilha Excel (.xlsx) exportada com sucesso!");
    } catch (err) {
      console.error("Erro ao exportar Excel:", err);
      toast.error("Erro ao gerar arquivo Excel");
    }
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        className="btn btn-secondary h-9.5 px-3 text-sm whitespace-nowrap shrink-0 flex items-center gap-2"
        style={{ border: "1px solid var(--color-border)" }}
        onClick={() => setAberto((v) => !v)}
        title="Exportar planilha"
      >
        <Download size={15} />
        <span className="hidden sm:inline">Exportar</span>
      </button>

      {aberto && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 6px)",
            background: "var(--color-surface-700)",
            border: "1px solid var(--color-border)",
            borderRadius: "10px",
            boxShadow: "0 12px 32px rgba(0,0,0,0.4)",
            minWidth: "180px",
            zIndex: 50,
            overflow: "hidden",
          }}
        >
          <button
            className="flex items-center gap-3 w-full px-4 py-3 text-sm hover:bg-surface-600 transition-colors"
            style={{ color: "var(--color-text-primary)" }}
            onClick={exportarCSV}
          >
            <FileText size={15} style={{ color: "var(--color-brand-400)" }} />
            Exportar CSV
          </button>
          <div style={{ height: "1px", background: "var(--color-border)" }} />
          <button
            className="flex items-center gap-3 w-full px-4 py-3 text-sm hover:bg-surface-600 transition-colors"
            style={{ color: "var(--color-text-primary)" }}
            onClick={exportarExcel}
          >
            <Download size={15} style={{ color: "#22c55e" }} />
            Exportar Excel (.xlsx)
          </button>
        </div>
      )}
    </div>
  );
}

function CampoDetalheChamado({ label, value, destaque = false }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div
        style={{
          color: "var(--color-text-muted)",
          fontSize: "0.7rem",
          fontWeight: 700,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          marginBottom: "4px",
        }}
      >
        {label}
      </div>
      <div
        style={{
          color: destaque ? "var(--color-brand-400)" : "var(--color-text-primary)",
          fontSize: "0.875rem",
          fontWeight: destaque ? 700 : 500,
          overflowWrap: "anywhere",
          whiteSpace: "pre-wrap",
        }}
      >
        {value ?? "—"}
      </div>
    </div>
  );
}

function ChamadoDetalhesModal({ chamado, onClose }) {
  const data = (valor, comHora = false) => {
    if (!valor) return "—";
    const parsed = new Date(valor);
    return Number.isNaN(parsed.getTime())
      ? "—"
      : format(parsed, comHora ? "dd/MM/yyyy 'às' HH:mm" : "dd/MM/yyyy");
  };
  const segmento = chamado.segmento
    ?.split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");

  return (
    <div
      className="modal-overlay"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        className="modal-content animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalhes-chamado-titulo"
        style={{ maxWidth: "760px", maxHeight: "90vh", overflowY: "auto" }}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-start gap-3">
            <div
              className="flex items-center justify-center rounded-lg"
              style={{ width: 38, height: 38, background: "var(--color-surface-700)", color: "var(--color-brand-400)" }}
            >
              <FileText size={19} />
            </div>
            <div>
              <h2 id="detalhes-chamado-titulo" style={{ fontSize: "1.05rem", fontWeight: 700 }}>
                Detalhes do chamado
              </h2>
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.8rem", marginTop: 3 }}>
                {chamado.numeroChamado || "Chamado sem número"}
              </p>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Fechar detalhes">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-5">
          <section>
            <h3 style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--color-text-secondary)", marginBottom: 12 }}>
              Informações do chamado
            </h3>
            <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              <CampoDetalheChamado label="Número do chamado" value={chamado.numeroChamado} destaque />
              <div>
                <div
                  style={{
                    color: "var(--color-text-muted)",
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                    marginBottom: "4px",
                  }}
                >
                  Status
                </div>
                <span className={`badge ${STATUS_BADGE[chamado.status] || "badge-neutral"}`}>
                  {STATUS_LABEL[chamado.status] || chamado.status || "—"}
                </span>
              </div>
              <CampoDetalheChamado label="Segmento" value={segmento} />
              <CampoDetalheChamado label="Empresa" value={chamado.empresa} />
              <CampoDetalheChamado label="Solicitação" value={chamado.solicitacao} />
              <CampoDetalheChamado label="Região" value={chamado.regiao} />
              <CampoDetalheChamado label="Unidade" value={chamado.unidade} />
              <CampoDetalheChamado label="Mau uso" value={chamado.mauUso ? "Sim" : "Não"} />
              <CampoDetalheChamado label="Valor" value={chamado.valor == null ? "—" : fmt(chamado.valor)} destaque />
            </div>
            <div
              style={{
                marginTop: 16,
                padding: 14,
                borderRadius: 10,
                background: "var(--color-surface-800)",
                border: "1px solid var(--color-border)",
              }}
            >
              <CampoDetalheChamado label="Descrição" value={chamado.descricao} />
            </div>
          </section>

          <section>
            <h3 style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--color-text-secondary)", marginBottom: 12 }}>
              Datas e documentos
            </h3>
            <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              <CampoDetalheChamado label="Data de abertura" value={data(chamado.dataAbertura)} />
              <CampoDetalheChamado label="Data de aprovação" value={data(chamado.dataAprovacao)} />
              <CampoDetalheChamado label="Data de finalização" value={data(chamado.dataResolucao)} />
              <CampoDetalheChamado label="Nº do orçamento" value={chamado.numeroOrcamento} />
              <CampoDetalheChamado label="Nº da OM" value={chamado.numeroOM} />
            </div>
          </section>

          <section>
            <h3 style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--color-text-secondary)", marginBottom: 12 }}>
              Registro no sistema
            </h3>
            <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              <CampoDetalheChamado label="Criado em" value={data(chamado.criadoEm, true)} />
              <CampoDetalheChamado label="Atualizado em" value={data(chamado.atualizadoEm, true)} />
            </div>
          </section>
        </div>

        <div className="flex justify-end pt-5 mt-5" style={{ borderTop: "1px solid var(--color-border)" }}>
          <button className="btn btn-secondary" onClick={onClose}>Fechar</button>
        </div>
      </div>
    </div>
  );
}

function ChamadoModal({ chamado, onClose }) {
  const qc = useQueryClient();
  const isEdit = !!chamado;
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: isEdit
      ? {
          ...chamado,
          dataAbertura: chamado.dataAbertura
            ? format(new Date(chamado.dataAbertura), "yyyy-MM-dd")
            : "",
          dataAprovacao: chamado.dataAprovacao
            ? format(new Date(chamado.dataAprovacao), "yyyy-MM-dd")
            : "",
          dataResolucao: chamado.dataResolucao
            ? format(new Date(chamado.dataResolucao), "yyyy-MM-dd")
            : "",
          valor: chamado.valor || "",
          solicitacao: chamado.solicitacao || "",
          numeroOM: chamado.numeroOM || "",
        }
      : {
          dataAbertura: format(new Date(), "yyyy-MM-dd"),
          dataAprovacao: "",
          dataResolucao: "",
          status: "AGUARDANDO_APROVACAO",
          mauUso: false,
          solicitacao: "",
          numeroOM: "",
        },
  });

  // ── Auto-preenche datas financeiras conforme o status ──
  const statusAtual = watch("status");
  const dataResolucaoAtual = watch("dataResolucao");
  const dataAprovacaoAtual = watch("dataAprovacao");
  const prevStatusRef = useRef(isEdit ? chamado?.status : "AGUARDANDO_APROVACAO");

  useEffect(() => {
    // Ao mudar para AGUARDANDO_OM_ENTREGA: aprovação financeira concluída
    if (
      statusAtual === "AGUARDANDO_OM_ENTREGA" &&
      prevStatusRef.current !== "AGUARDANDO_OM_ENTREGA" &&
      !dataAprovacaoAtual
    ) {
      setValue("dataAprovacao", format(new Date(), "yyyy-MM-dd"), {
        shouldDirty: true,
      });
    }

    // Ao mudar para FINALIZADO: processo burocrático completo (OM + Aprovação)
    if (
      statusAtual === "FINALIZADO" &&
      prevStatusRef.current !== "FINALIZADO"
    ) {
      if (!dataResolucaoAtual) {
        setValue("dataResolucao", format(new Date(), "yyyy-MM-dd"), {
          shouldDirty: true,
        });
      }
      if (!dataAprovacaoAtual) {
        setValue("dataAprovacao", format(new Date(), "yyyy-MM-dd"), {
          shouldDirty: true,
        });
      }
    }

    prevStatusRef.current = statusAtual;
  }, [statusAtual, dataResolucaoAtual, dataAprovacaoAtual, setValue]);

  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit
        ? chamadosService.atualizar(chamado.id, data)
        : chamadosService.criar(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["chamados"] });
      qc.invalidateQueries({ queryKey: ["dashboard-resumo"] });
      toast.success(isEdit ? "Chamado atualizado!" : "Chamado criado!");
      onClose();
    },
    onError: (err) =>
      toast.error(err.response?.data?.message || "Erro ao salvar"),
  });

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal-content animate-fade-in"
        style={{ maxWidth: "640px" }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 style={{ fontSize: "1rem", fontWeight: 700 }}>
            {isEdit ? "Editar Chamado" : "Novo Chamado"}
          </h2>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            style={{ padding: "4px" }}
          >
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={handleSubmit((d) => mutation.mutate(d))}
          className="flex flex-col gap-4"
        >
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "1fr 1fr" }}
          >
            <div>
              <label className="label">Data de Abertura *</label>
              <input
                type="date"
                className="input"
                {...register("dataAbertura", { required: "Obrigatório" })}
              />
              {errors.dataAbertura && (
                <p className="field-error">{errors.dataAbertura.message}</p>
              )}
            </div>
            <div>
              <label className="label">Nº do Chamado (CSA) *</label>
              <input
                className="input"
                placeholder="CSA-00000"
                {...register("numeroChamado", { required: "Obrigatório" })}
              />
            </div>
            <div>
              <label className="label">Solicitação</label>
              <input
                className="input"
                placeholder="Nº da Solicitação"
                {...register("solicitacao")}
              />
            </div>
            <div>
              <label className="label">Segmento *</label>
              <select
                className="select"
                {...register("segmento", { required: "Obrigatório" })}
              >
                <option value="">Selecione...</option>
                {SEGMENTOS.map((s) => (
                  <option key={s} value={s}>
                    {s
                      .split("_")
                      .map(
                        (word) => word.charAt(0) + word.slice(1).toLowerCase(),
                      )
                      .join(" ")}
                  </option>
                ))}
              </select>
              {errors.segmento && (
                <p className="field-error">{errors.segmento.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="label">Empresa *</label>
            <input
              className="input"
              placeholder="Nome da empresa"
              {...register("empresa", { required: "Obrigatório" })}
            />
          </div>

          <div>
            <label className="label">Descrição *</label>
            <textarea
              className="input"
              rows={2}
              style={{ resize: "vertical" }}
              {...register("descricao", { required: "Obrigatório" })}
            />
          </div>

          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "1fr 1fr 1fr" }}
          >
            <div>
              <label className="label">Nº Orçamento</label>
              <input
                className="input"
                placeholder="ORC-000"
                {...register("numeroOrcamento")}
              />
            </div>
            <div>
              <label className="label">Nº da OM</label>
              <input
                className="input"
                placeholder="Nº da OM"
                {...register("numeroOM")}
              />
            </div>
            <div>
              <label className="label">
                Data de Aprovação
                {["AGUARDANDO_OM_ENTREGA", "FINALIZADO"].includes(statusAtual) && (
                  <span
                    style={{
                      marginLeft: "6px",
                      fontSize: "0.7rem",
                      color: "var(--color-info, #0284c7)",
                      fontWeight: 600,
                    }}
                  >
                    ✓ preenchida automaticamente
                  </span>
                )}
              </label>
              <input
                type="date"
                className="input"
                {...register("dataAprovacao")}
              />
            </div>
          </div>

          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "1fr 1fr 1fr" }}
          >
            <div>
              <label className="label">Valor (R$)</label>
              <input
                type="number"
                step="0.01"
                className="input"
                placeholder="0,00"
                {...register("valor")}
              />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" {...register("status")}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">
                Data de Finalização
                {statusAtual === "FINALIZADO" && (
                  <span
                    style={{
                      marginLeft: "6px",
                      fontSize: "0.7rem",
                      color: "var(--color-success)",
                      fontWeight: 600,
                    }}
                  >
                    ✓ preenchida automaticamente
                  </span>
                )}
              </label>
              <input
                type="date"
                className="input"
                {...register("dataResolucao")}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="mauUso"
              className="w-4 h-4 rounded"
              style={{ accentColor: "var(--color-brand-500)" }}
              {...register("mauUso")}
            />
            <label
              htmlFor="mauUso"
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-secondary)",
                cursor: "pointer",
              }}
            >
              Mau uso
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : null}
              {isEdit ? "Salvar" : "Criar Chamado"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CorporativoRegiaoDetalhe({ regiao, mes, ano, onBack }) {
  const [paretoHelpOpen, setParetoHelpOpen] = useState(false);
  const { data: detalhe, isLoading } = useQuery({
    queryKey: ["dashboard-detalhe-regional", regiao, mes, ano],
    queryFn: () =>
      dashboardService
        .detalheRegional(regiao, { mes: parseInt(mes), ano: parseInt(ano) })
        .then((r) => r.data),
  });

  if (isLoading)
    return (
      <div
        className="skeleton"
        style={{ height: "400px", borderRadius: "12px" }}
      />
    );
  if (!detalhe)
    return (
      <p
        style={{
          padding: "2rem",
          textAlign: "center",
          color: "var(--color-text-muted)",
        }}
      >
        Erro ao carregar dados da regional.
      </p>
    );

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <ArrowLeft size={18} /> Voltar
        </button>
        <h2 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
          Análise Consolidada: {regiao}
        </h2>
      </div>

      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}
      >
        <div
          className="card"
          style={{
            padding: "20px",
            borderLeft: "4px solid var(--color-brand-500)",
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="flex items-center justify-center w-10 h-10 rounded-lg"
              style={{
                background: "var(--color-brand-100)",
                color: "var(--color-brand-600)",
              }}
            >
              <DollarSign size={20} />
            </div>
            <h3
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
              }}
            >
              Total Gasto (Mês)
            </h3>
          </div>
          <div className="flex items-end gap-2">
            <span
              style={{
                fontSize: "1.75rem",
                fontWeight: 800,
                color: "var(--color-text-primary)",
              }}
            >
              {fmt(detalhe.financeiro?.totalGasto)}
            </span>
          </div>
          <p
            style={{
              fontSize: "0.75rem",
              color: "var(--color-text-muted)",
              marginTop: "8px",
            }}
          >
            Referente a{" "}
            <strong
              style={{ color: "var(--color-brand-400)", fontSize: "0.875rem" }}
            >
              {detalhe.financeiro?.totalChamados} chamados
            </strong>{" "}
            abertos.
          </p>
        </div>

        <div
          className="card"
          style={{
            padding: "20px",
            borderLeft: "4px solid var(--color-danger)",
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-red-100 text-red-600">
              <AlertTriangle size={20} />
            </div>
            <h3
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "var(--color-danger-600)",
                textTransform: "uppercase",
              }}
            >
              Registros de Mau Uso
            </h3>
          </div>
          <div className="flex items-end gap-2">
            <span
              style={{
                fontSize: "1.75rem",
                fontWeight: 800,
                color: "var(--color-danger-700)",
              }}
            >
              {detalhe.financeiro?.mauUso?.quantidade ?? 0}
            </span>
            <span
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-muted)",
                marginBottom: "6px",
                fontWeight: 600,
              }}
            >
              registros
            </span>
          </div>
          <p
            style={{
              fontSize: "0.75rem",
              color: "var(--color-text-muted)",
              marginTop: "8px",
            }}
          >
            Prejuízo estimado:{" "}
            <strong
              style={{
                color: "var(--color-danger)",
                fontSize: "0.875rem",
                fontWeight: 700,
              }}
            >
              {fmt(detalhe.financeiro?.mauUso?.valor)}
            </strong>
          </p>
        </div>
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        <div
          className="card"
          style={{ display: "flex", flexDirection: "column", height: "420px" }}
        >
          <h3
            className="flex items-center gap-2 mb-4"
            style={{ fontSize: "0.875rem", fontWeight: 600 }}
          >
            <BarChart3 size={16} /> Gastos por Segmento
          </h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={detalhe.segmentos} layout="vertical">
                <XAxis type="number" hide />
                <YAxis
                  dataKey="segmento"
                  type="category"
                  width={100}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip content={<TooltipCustom />} />
                <Bar dataKey="valor" radius={[0, 4, 4, 0]} name="Valor">
                  {detalhe.segmentos?.map((_, i) => (
                    <Cell key={i} fill={CORES[i % CORES.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div
          className="card"
          style={{ display: "flex", flexDirection: "column", height: "420px" }}
        >
          <div className="flex flex-col gap-1 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2
                  size={16}
                  style={{ color: "var(--color-brand-500)" }}
                />
                <h3
                  style={{
                    fontSize: "0.875rem",
                    fontWeight: 700,
                    color: "var(--color-text-primary)",
                  }}
                >
                  Concentração por Fornecedor (Risco)
                </h3>
                <InfoTooltip
                  title="Concentração de Budget"
                  text="Mostra quanto do budget da regional está concentrado em cada fornecedor. Se algum passar de 40%, o painel sinaliza risco de dependência."
                  balloonStyle={{
                    left: "70%",
                    transform: "translateX(-70%)",
                    bottom: "calc(100% + 8px)",
                    top: "auto",
                  }}
                />
              </div>
            </div>
            <p
              style={{
                fontSize: "0.8125rem",
                color: "var(--color-text-muted)",
              }}
            >
              Share do budget mensal por empresa de manutenção.
            </p>
          </div>

          {(() => {
            const totalGasto = detalhe.financeiro?.totalGasto || 1;
            const fornecedoresComShare =
              detalhe.empresas?.map((item) => ({
                ...item,
                share: (item.valor / totalGasto) * 100,
              })) || [];
            const criticos = fornecedoresComShare.filter((f) => f.share > 40);
            const top1 = fornecedoresComShare[0];

            return (
              <>
                <div
                  className="flex items-center justify-between gap-3 flex-wrap mb-4"
                  style={{
                    padding: "10px 12px",
                    borderRadius: "10px",
                    background:
                      criticos.length > 0
                        ? "rgba(239,68,68,0.08)"
                        : "rgba(16,185,129,0.08)",
                    border: `1px solid ${criticos.length > 0 ? "rgba(239,68,68,0.22)" : "rgba(16,185,129,0.22)"}`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      size={16}
                      style={{
                        color:
                          criticos.length > 0
                            ? "var(--color-danger)"
                            : "var(--color-success)",
                      }}
                    />
                    <span
                      style={{
                        fontSize: "0.8125rem",
                        color: "var(--color-text-secondary)",
                      }}
                    >
                      {criticos.length > 0
                        ? `Alerta: ${criticos.length} fornecedor(es) acima de 40% do budget.`
                        : "Distribuição sem concentração crítica acima de 40%."}
                    </span>
                  </div>
                  {top1 && (
                    <span
                      className={
                        criticos.length > 0
                          ? "badge badge-danger"
                          : "badge badge-success"
                      }
                      style={{ fontSize: "0.75rem" }}
                    >
                      Top 1: {top1.empresa} • {top1.share.toFixed(1)}%
                    </span>
                  )}
                </div>

                <div
                  className="flex flex-col gap-2 custom-scrollbar"
                  style={{
                    flex: 1,
                    overflowY: "auto",
                    paddingRight: "4px",
                  }}
                >
                  {fornecedoresComShare.map((item, i) => {
                    const isCritico = item.share > 40;
                    return (
                      <div
                        key={`${item.empresa}-${i}`}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          background: isCritico
                            ? "rgba(239,68,68,0.05)"
                            : "var(--color-surface-700)",
                          border: isCritico
                            ? "1px solid rgba(239,68,68,0.2)"
                            : "1px solid var(--color-border)",
                          position: "relative",
                          overflow: "hidden",
                          flexShrink: 0,
                        }}
                      >
                        {/* Barra de Progresso no Fundo */}
                        <div
                          style={{
                            position: "absolute",
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: `${item.share}%`,
                            background: isCritico
                              ? "rgba(239, 68, 68, 0.15)"
                              : "rgba(14, 165, 233, 0.08)",
                            transition: "width 0.5s ease-out",
                          }}
                        />

                        <div className="flex items-center justify-between gap-3 relative z-10">
                          <div className="flex flex-col min-w-0">
                            <span
                              style={{
                                fontSize: "0.8125rem",
                                fontWeight: 700,
                                color: "var(--color-text-primary)",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                              title={item.empresa}
                            >
                              {item.empresa}
                            </span>
                            <span
                              style={{
                                fontSize: "0.65rem",
                                color: "var(--color-text-muted)",
                              }}
                            >
                              {fmt(item.valor)}
                            </span>
                          </div>

                          <div className="flex flex-col items-end shrink-0">
                            <div className="flex items-center gap-1">
                              {isCritico && (
                                <AlertTriangle
                                  size={10}
                                  style={{ color: "var(--color-danger)" }}
                                />
                              )}
                              <span
                                style={{
                                  fontSize: "0.875rem",
                                  fontWeight: 800,
                                  color: isCritico
                                    ? "var(--color-danger)"
                                    : "var(--color-brand-400)",
                                }}
                              >
                                {item.share.toFixed(1)}%
                              </span>
                            </div>
                            {isCritico && (
                              <span
                                style={{
                                  fontSize: "0.55rem",
                                  color: "var(--color-danger)",
                                  fontWeight: 700,
                                  textTransform: "uppercase",
                                }}
                              >
                                Crítico
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p
                  style={{
                    fontSize: "0.65rem",
                    color: "var(--color-text-muted)",
                    marginTop: "12px",
                    borderTop: "1px solid var(--color-border)",
                    paddingTop: "8px",
                  }}
                >
                  * Alertas para fornecedores com mais de 40% de participação.
                </p>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

function PainelExecutivo({ mes, ano }) {
  const [paretoTipo, setParetoTipo] = useState("segmentos"); // 'segmentos' ou 'empresas'

  const { data: res, isLoading } = useQuery({
    queryKey: ["dashboard-executivo", mes, ano],
    queryFn: () =>
      dashboardService
        .executivo({ mes: parseInt(mes), ano: parseInt(ano) })
        .then((r) => r.data),
  });

  if (isLoading)
    return (
      <div className="flex justify-center p-12">
        <Loader2
          className="animate-spin"
          style={{ color: "var(--color-brand-500)" }}
          size={32}
        />
      </div>
    );
  if (!res) return null;

  const {
    comparativo,
    ticketMedio,
    top5Lojas,
    fornecedores,
    paretoSegmentos,
    paretoEmpresas,
  } = res;

  // Usar dados baseado no tipo selecionado
  const paretoData =
    paretoTipo === "segmentos" ? paretoSegmentos : paretoEmpresas;
  const paretoLabel = paretoTipo === "segmentos" ? "segmento" : "empresa";
  const paretoTitle =
    paretoTipo === "segmentos"
      ? "Pareto de Segmentos"
      : "Pareto de Empresas (Fornecedores)";
  const fornecedoresCriticos = fornecedores.filter(
    (item) => Number(item.share || 0) > 40,
  );
  const principalFornecedor = fornecedores[0] || null;
  const maiorShareFornecedor = Number(principalFornecedor?.share || 0);

  return (
    <div className="flex flex-col gap-6 animate-fade-in mb-8">
      {/* Cards KPI */}
      <div
        className="grid gap-4"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}
      >
        <div
          className="card"
          style={{
            padding: "20px",
            borderLeft: "4px solid var(--color-brand-500)",
          }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div
              className="p-2 rounded-lg"
              style={{
                background: "var(--color-brand-100)",
                color: "var(--color-brand-600)",
              }}
            >
              <DollarSign size={20} />
            </div>
            <h3
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
              }}
            >
              Total Mês Atual
            </h3>
          </div>
          <div className="flex items-end gap-2">
            <span
              style={{
                fontSize: "1.75rem",
                fontWeight: 800,
                color: "var(--color-text-primary)",
              }}
            >
              {fmt(comparativo.atual)}
            </span>
          </div>
        </div>

        <div
          className={`card`}
          style={{
            padding: "20px",
            borderLeft: `4px solid ${comparativo.variacao > 0 ? "var(--color-danger)" : "var(--color-success)"}`,
          }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div
              className={`p-2 rounded-lg ${comparativo.variacao > 0 ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"}`}
            >
              {comparativo.variacao > 0 ? (
                <TrendingUp size={20} />
              ) : (
                <TrendingDown size={20} />
              )}
            </div>
            <h3
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
              }}
            >
              Variação (vs. Mês Anterior)
            </h3>
          </div>
          <div className="flex items-end gap-2">
            <span
              style={{
                fontSize: "1.75rem",
                fontWeight: 800,
                color: "var(--color-text-primary)",
              }}
            >
              {comparativo.variacao > 0 ? "+" : ""}
              {comparativo.variacao.toFixed(1)}%
            </span>
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--color-text-muted)",
                marginBottom: "6px",
              }}
            >
              ({fmt(comparativo.passado)})
            </span>
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: "20px",
            borderLeft: "4px solid var(--color-warning)",
          }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-orange-100 text-orange-600">
              <Activity size={20} />
            </div>
            <h3
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
              }}
            >
              Ticket Médio
            </h3>
          </div>
          <div className="flex items-end gap-2">
            <span
              style={{
                fontSize: "1.75rem",
                fontWeight: 800,
                color: "var(--color-text-primary)",
              }}
            >
              {fmt(ticketMedio)}
            </span>
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--color-text-muted)",
                marginBottom: "6px",
              }}
            >
              por chamado
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top 5 Lojas */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Store size={20} style={{ color: "var(--color-danger)" }} />
            <h3
              style={{
                fontSize: "1.125rem",
                fontWeight: 700,
                color: "var(--color-text-primary)",
              }}
            >
              Top 10 Lojas Críticas (Custo)
            </h3>
          </div>
          <div className="flex flex-col  gap-3">
            {top5Lojas.map((loja, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center p-3 rounded-lg"
                style={{ background: "var(--color-surface-600)" }}
              >
                <span
                  style={{
                    fontWeight: 600,
                    color: "var(--color-text-primary)",
                  }}
                >
                  {idx + 1}. {loja.unidade}
                </span>
                <span style={{ fontWeight: 700, color: "var(--color-danger)" }}>
                  {fmt(loja.valor)}
                </span>
              </div>
            ))}
            {top5Lojas.length === 0 && (
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Sem dados reportados.
              </p>
            )}
          </div>
        </div>

        {/* Fornecedores */}
        <div className="card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Factory size={20} style={{ color: "var(--color-brand-500)" }} />
            <div style={{ flex: 1 }}>
              <div className="flex items-center gap-2">
                <h3
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: 700,
                    color: "var(--color-text-primary)",
                  }}
                >
                  Concentração por Fornecedor
                </h3>
                <InfoTooltip
                  title="Concentração de Budget"
                  text="Mostra quanto do budget do mês está concentrado em cada fornecedor. Se algum passar de 40%, o painel sinaliza risco de dependência."
                  balloonStyle={{
                    left: "80%",
                    transform: "translateX(-80%)",
                    bottom: "calc(100% + 8px)",
                    top: "auto",
                  }}
                />
              </div>
              <p
                style={{
                  fontSize: "0.8125rem",
                  color: "var(--color-text-muted)",
                  marginTop: "4px",
                }}
              >
                Share do budget mensal por empresa de manutenção.
              </p>
            </div>
          </div>
          <div
            className="flex items-center justify-between gap-3 flex-wrap mb-4"
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              background:
                fornecedoresCriticos.length > 0
                  ? "rgba(239,68,68,0.08)"
                  : "rgba(16,185,129,0.08)",
              border: `1px solid ${
                fornecedoresCriticos.length > 0
                  ? "rgba(239,68,68,0.22)"
                  : "rgba(16,185,129,0.22)"
              }`,
            }}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle
                size={16}
                style={{
                  color:
                    fornecedoresCriticos.length > 0
                      ? "var(--color-danger)"
                      : "var(--color-success)",
                }}
              />
              <span
                style={{
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {fornecedoresCriticos.length > 0
                  ? `Alerta: ${fornecedoresCriticos.length} fornecedor(es) acima de 40% do budget.`
                  : "Distribuição sem concentração crítica acima de 40%."}
              </span>
            </div>
            {principalFornecedor && (
              <span
                className={
                  fornecedoresCriticos.length > 0
                    ? "badge badge-danger"
                    : "badge badge-success"
                }
                style={{ fontSize: "0.75rem" }}
              >
                Top 1: {principalFornecedor.empresa} •{" "}
                {maiorShareFornecedor.toFixed(1)}%
              </span>
            )}
          </div>
          <div className="grid gap-4 items-start lg:grid-cols-2">
            <div
              style={{
                minWidth: 0,
                height: "clamp(260px, 48vw, 420px)",
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={fornecedores}
                    dataKey="valor"
                    nameKey="empresa"
                    cx="50%"
                    cy="50%"
                    outerRadius="72%"
                    innerRadius="44%"
                  >
                    {fornecedores.map((_, i) => (
                      <Cell key={i} fill={CORES[i % CORES.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div
              className="flex flex-col gap-2"
              style={{
                maxHeight: "clamp(220px, 42vw, 420px)",
                overflowY: "auto",
                paddingRight: "4px",
              }}
            >
              {fornecedores.map((item, i) => {
                const isCritico = Number(item.share || 0) > 40;
                return (
                  <div
                    key={`${item.empresa}-${i}`}
                    className="flex items-center justify-between gap-3"
                    style={{
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: isCritico
                        ? "rgba(239,68,68,0.08)"
                        : "var(--color-surface-700)",
                      border: isCritico
                        ? "1px solid rgba(239,68,68,0.22)"
                        : "1px solid var(--color-border)",
                    }}
                  >
                    <div
                      className="flex items-center gap-2"
                      style={{ minWidth: 0 }}
                    >
                      <span
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "999px",
                          background: CORES[i % CORES.length],
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontSize: "0.8125rem",
                          color: "var(--color-text-secondary)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                        title={item.empresa}
                      >
                        {item.empresa}
                      </span>
                    </div>
                    <strong
                      style={{
                        fontSize: "0.8rem",
                        color: isCritico
                          ? "var(--color-danger)"
                          : "var(--color-text-primary)",
                        flexShrink: 0,
                      }}
                    >
                      {Number(item.share || 0).toFixed(1)}%
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Pareto */}
      <div className="card p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Tag size={20} style={{ color: "var(--color-brand-600)" }} />
            <div className="flex items-center gap-2">
              <h3
                style={{
                  fontSize: "1.125rem",
                  fontWeight: 700,
                  color: "var(--color-text-primary)",
                }}
              >
                {paretoTitle}
              </h3>
              <InfoTooltip
                title="Análise de Pareto (ABC)"
                text="As barras mostram os maiores custos e a linha mostra a porcentagem acumulada. Use para ver quais poucos itens concentram a maior parte do gasto."
                balloonStyle={{
                  left: "50%",
                  transform: "translateX(-50%)",
                  bottom: "calc(100% + 8px)",
                  top: "auto",
                }}
              />
            </div>
          </div>
          <select
            value={paretoTipo}
            onChange={(e) => setParetoTipo(e.target.value)}
            className="select"
            style={{
              width: "auto",
              height: "32px",
              padding: "0 10px",
              fontSize: "0.75rem",
            }}
          >
            <option value="segmentos">Por Segmentos</option>
            <option value="empresas">Por Empresas</option>
          </select>
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart
            data={paretoData}
            margin={{ top: 10, right: 10, bottom: 20, left: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--color-border)"
              opacity={0.5}
            />
            <XAxis
              dataKey={paretoLabel}
              tick={{ fontSize: 10, fill: "var(--color-text-muted)" }}
              axisLine={false}
              tickLine={false}
              height={60}
              interval={0}
              textAnchor="end"
              angle={-35}
            />
            <YAxis
              yAxisId="left"
              tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 11, fill: "var(--color-danger)" }}
              axisLine={false}
              tickLine={false}
              domain={[0, 100]}
            />
            <Tooltip content={<TooltipCustom />} />
            <Bar
              yAxisId="left"
              dataKey="valor"
              fill="var(--color-brand-500)"
              radius={[4, 4, 0, 0]}
              name="Custo"
              barSize={40}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="acumulado"
              stroke="var(--color-danger)"
              strokeWidth={3}
              dot={{ r: 3, fill: "var(--color-danger)", strokeWidth: 2 }}
              activeDot={{ r: 5 }}
              name="% Acumulada"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function CorporativoRegioes({ onSelect, mes, ano, regioesContexto }) {
  const { data: regionalRes = {}, isLoading } = useQuery({
    queryKey: ["dashboard-regional", mes, ano],
    queryFn: () =>
      dashboardService
        .regional({ mes: parseInt(mes), ano: parseInt(ano) })
        .then((r) => r.data),
  });

  if (isLoading)
    return (
      <div
        className="grid gap-5"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}
      >
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="skeleton"
            style={{ height: "120px", borderRadius: "12px" }}
          />
        ))}
      </div>
    );

  const regionalData = regionalRes?.data || [];
  let regioesOrdenadas = [...regionalData].sort(
    (a, b) => (b.gastosMes || 0) - (a.gastosMes || 0),
  );
  if (regioesContexto) {
    regioesOrdenadas = regioesOrdenadas.filter((r) =>
      regioesContexto.includes(r.regiao.toUpperCase()),
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <h2 style={{ fontSize: "1.25rem", fontWeight: 700 }}>
        Controle por Regional
      </h2>
      <div
        className="grid gap-5"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}
      >
        {regioesOrdenadas.map((reg) => (
          <div
            key={reg.regiao}
            className="card hover-scale pointer"
            style={{ padding: "20px" }}
            onClick={() => onSelect(reg.regiao)}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center"
                  style={{
                    background: "var(--color-brand-100)",
                    color: "var(--color-brand-600)",
                  }}
                >
                  <MapPin size={20} />
                </div>
                <h3 style={{ fontSize: "1.125rem", fontWeight: 700 }}>
                  {reg.regiao}
                </h3>
              </div>
              <ChevronRight
                size={20}
                style={{ color: "var(--color-text-muted)" }}
              />
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-border">
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Gasto Mensal:
              </span>
              <span
                style={{
                  fontSize: "0.925rem",
                  fontWeight: 700,
                  color: "var(--color-success)",
                }}
              >
                {fmt(reg.gastosMes)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnaliseLojaHistorico({ historico, isLoading, height = 240 }) {
  if (isLoading)
    return (
      <div className="card p-6">
        <div
          className="skeleton"
          style={{ height: `${height + 20}px`, borderRadius: "8px" }}
        />
      </div>
    );
  if (!historico?.length) return null;

  return (
    <div
      className="card p-6"
      style={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp size={18} style={{ color: "var(--color-success)" }} />
        <h3
          style={{
            fontSize: "0.875rem",
            fontWeight: 600,
            color: "var(--color-text-primary)",
          }}
        >
          Evolução Mensal de Gastos
        </h3>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart
            data={historico}
            margin={{ top: 10, right: 20, bottom: 0, left: 10 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--color-border)"
            />
            <XAxis
              dataKey="mes"
              tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
            />
            <YAxis
              tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div
                    style={{
                      background: "var(--color-surface-700)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "8px",
                      padding: "10px 14px",
                      fontSize: "0.8125rem",
                    }}
                  >
                    <p
                      style={{
                        color: "var(--color-text-secondary)",
                        marginBottom: "4px",
                        fontWeight: 600,
                      }}
                    >
                      {label}
                    </p>
                    {payload.map((p, i) => (
                      <p key={i} style={{ color: p.color }}>
                        {p.name}:{" "}
                        {p.name === "Chamados" ? p.value : fmt(p.value)}
                      </p>
                    ))}
                  </div>
                );
              }}
            />
            <Legend
              verticalAlign="top"
              align="right"
              wrapperStyle={{ fontSize: "0.75rem", paddingBottom: "8px" }}
            />
            <Bar
              dataKey="valorRegular"
              name="OPEX"
              stackId="a"
              fill="var(--color-brand-500)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="valorLAUDOS"
              name="Laudos"
              stackId="a"
              fill="#a78bfa"
              radius={[0, 0, 4, 4]}
            />
            <Bar
              dataKey="valorPCI"
              name="PCI"
              stackId="a"
              fill="#e2670f"
              radius={[0, 0, 4, 4]}
            />
            <Line
              type="monotone"
              dataKey="quantidade"
              name="Chamados"
              stroke="var(--color-warning)"
              strokeWidth={2}
              dot={{ r: 3 }}
              yAxisId={0}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Paginacao({ paginaAtual, totalPaginas, onMudar }) {
  if (totalPaginas <= 1) return null;
  const visiveis = new Set(
    [1, totalPaginas, paginaAtual, paginaAtual - 1, paginaAtual + 1].filter(
      (p) => p >= 1 && p <= totalPaginas,
    ),
  );
  const lista = [...visiveis].sort((a, b) => a - b);

  return (
    <div className="flex items-center justify-center gap-1 mt-4">
      <button
        className="btn btn-ghost btn-sm"
        style={{ padding: "4px 8px" }}
        disabled={paginaAtual === 1}
        onClick={() => onMudar(paginaAtual - 1)}
      >
        <ChevronLeft size={16} />
      </button>
      {lista.map((p, i) => {
        const prev = lista[i - 1];
        return (
          <span key={p} className="flex items-center gap-1">
            {prev && p - prev > 1 && (
              <span
                style={{ color: "var(--color-text-muted)", padding: "0 2px" }}
              >
                ...
              </span>
            )}
            <button
              className={`btn btn-sm ${paginaAtual === p ? "btn-primary" : "btn-ghost"}`}
              style={{ minWidth: "32px", padding: "4px 8px" }}
              onClick={() => onMudar(p)}
            >
              {p}
            </button>
          </span>
        );
      })}
      <button
        className="btn btn-ghost btn-sm"
        style={{ padding: "4px 8px" }}
        disabled={paginaAtual === totalPaginas}
        onClick={() => onMudar(paginaAtual + 1)}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

export default function ChamadosPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mesParam = searchParams.get("mes");
  const anoParam = searchParams.get("ano");
  const regiaoParam = searchParams.get("regiao");
  const unidadeParam = searchParams.get("unidade");
  const viewParam = searchParams.get("view");

  const qc = useQueryClient();
  const [modal, setModal] = useState(null);
  const [chamadoVisualizacao, setChamadoVisualizacao] = useState(null);
  const [modalIa, setModalIa] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState({ status: "", segmento: "" });
  const [periodo, setPeriodo] = useState(() => {
    const mesInicial = mesParam
      ? String(mesParam).padStart(2, "0")
      : format(new Date(), "MM");
    const anoInicial = anoParam || format(new Date(), "yyyy");
    return `${anoInicial}-${mesInicial}`;
  });

  const [ano, mes] = periodo.split("-");

  const hasDrilldown = [
    "ADMINISTRADOR",
    "DIRETOR",
    "GERENTE",
    "COORDENADOR",
    "GESTOR",
  ].includes(usuario?.role);
  const canWrite = usuario?.role !== "OPERACAO";
  const getInitialEtapa = (role) => {
    if (!hasDrilldown) return "chamados";
    if (["ADMINISTRADOR", "DIRETOR"].includes(role)) return "gerentes";
    if (role === "GERENTE") return "coordenadores";
    if (role === "COORDENADOR") return "regionais";
    if (["GESTOR", "OPERACAO"].includes(role)) return "chamados";
    return "regionais";
  };
  const [etapa, setEtapa] = useState(() => getInitialEtapa(usuario?.role));

  const [gerenteSelecionado, setGerenteSelecionado] = useState(null);
  const [coordenadorSelecionado, setCoordenadorSelecionado] = useState(null);
  const [regionalSelecionada, setRegionalSelecionada] = useState(null);
  const [lojaSelecionada, setLojaSelecionada] = useState(() => {
    if (["GESTOR", "OPERACAO"].includes(usuario?.role) && usuario?.loja) {
      return usuario.loja;
    }
    return null;
  });
  const [visualizandoAnalise, setVisualizandoAnalise] = useState(false);
  const [paretoTipo, setParetoTipo] = useState("segmentos"); // 'segmentos' ou 'empresas'
  const [paretoHelpOpen, setParetoHelpOpen] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filtros, busca, periodo, regionalSelecionada, lojaSelecionada]);

  useEffect(() => {
    if (!hasDrilldown) return;

    if (regiaoParam && unidadeParam) {
      setRegionalSelecionada(regiaoParam);
      setLojaSelecionada({ nome: unidadeParam, unidade: unidadeParam });
      setEtapa("chamados");
      return;
    }

    if (regiaoParam) {
      setRegionalSelecionada(regiaoParam);
      setLojaSelecionada(null);
      setEtapa(viewParam === "regional-bi" ? "lojas" : "chamados");
    }
  }, [hasDrilldown, regiaoParam, unidadeParam, viewParam]);

  const splitRegions = (r) =>
    r
      ? r
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      : [];
  const hasOverlap = (r1, r2) => {
    const arr1 = splitRegions(r1);
    const arr2 = splitRegions(r2);
    return arr1.some((r) => arr2.includes(r));
  };

  const { data: gerentesData, isLoading: loadingGerentes } = useQuery({
    queryKey: ["gerentes-fin"],
    queryFn: () =>
      usuariosService
        .listar({ role: "GERENTE", limit: 100, ativo: true })
        .then((r) => r.data?.data || []),
    enabled:
      ["ADMINISTRADOR", "DIRETOR"].includes(usuario?.role) &&
      etapa === "gerentes",
  });

  const { data: coordenadoresData, isLoading: loadingCoordenadores } = useQuery(
    {
      queryKey: ["coordenadores-fin"],
      queryFn: () =>
        usuariosService
          .listar({ role: "COORDENADOR", limit: 100, ativo: true })
          .then((r) => r.data?.data || []),
      enabled: ["ADMINISTRADOR", "DIRETOR", "GERENTE"].includes(usuario?.role),
    },
  );

  const coordenadoresFiltrados = (() => {
    if (!coordenadoresData) return [];
    // Filtro estrito: Apenas coordenadores e remove o próprio usuário caso apareça
    let base = coordenadoresData.filter(
      (u) => u.role === "COORDENADOR" && u.id !== usuario?.id,
    );

    if (usuario?.role === "GERENTE")
      return base.filter((c) => hasOverlap(c.regiao, usuario.regiao));
    if (gerenteSelecionado)
      return base.filter((c) =>
        hasOverlap(c.regiao, gerenteSelecionado.regiao),
      );
    return base;
  })();

  const regioesDoContexto = (() => {
    if (coordenadorSelecionado)
      return splitRegions(coordenadorSelecionado.regiao);
    if (usuario?.role === "COORDENADOR") return splitRegions(usuario.regiao);
    return null;
  })();

  // Busca lojas quando estiver na etapa "lojas"
  const { data: lojasRes, isLoading: loadingLojas } = useQuery({
    queryKey: ["lojas", regionalSelecionada],
    queryFn: () => lojasService.listar({ limit: 1000 }).then((r) => r.data), // Ideally we would pass regiao, filtering below
    enabled: etapa === "lojas" && !!regionalSelecionada,
  });

  const lojasDaRegional = (lojasRes?.data || lojasRes || []).filter(
    (l) => l.regiao === regionalSelecionada,
  );

  // Busca chamados da loja selecionada (ou geral se não houver drilldown)
  const { data, isLoading } = useQuery({
    queryKey: [
      "chamados",
      filtros,
      ano,
      mes,
      regionalSelecionada,
      lojaSelecionada?.nome,
      page,
      busca,
      visualizandoAnalise,
    ],
    queryFn: () =>
      chamadosService
        .listar({
          ...filtros,
          ano,
          mes,
          regiao:
            hasDrilldown && lojaSelecionada ? undefined : regionalSelecionada, // Se tem loja, busca direto pela loja
          unidade: lojaSelecionada?.nome,
          page: visualizandoAnalise ? 1 : page,
          busca: visualizandoAnalise ? undefined : busca,
          limit: visualizandoAnalise ? 10000 : 20,
        })
        .then((r) => r.data),
    enabled: etapa === "chamados",
  });

  // Resumo financeiro OPEX do período — usado para o total no cabeçalho (correto, não paginado)
  const { data: resumoData } = useQuery({
    queryKey: [
      "chamados-resumo",
      ano,
      mes,
      regionalSelecionada,
      lojaSelecionada?.nome,
    ],
    queryFn: () =>
      chamadosService
        .resumoMensal({
          ano,
          mes,
          regiao: regionalSelecionada || undefined,
          unidade: lojaSelecionada?.nome || undefined,
        })
        .then((r) => r.data),
    enabled: etapa === "chamados" && ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR", "OPERACAO"].includes(usuario?.role),
  });

  const remover = useMutation({
    mutationFn: (id) => chamadosService.remover(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["chamados"] });
      toast.success("Chamado removido");
    },
    onError: () => toast.error("Erro ao remover"),
  });

  const { data: historicoData, isLoading: historicoLoading } = useQuery({
    queryKey: [
      "historico-mensal-loja",
      regionalSelecionada,
      lojaSelecionada?.nome,
    ],
    queryFn: () =>
      dashboardService
        .historicoMensal({
          regiao: regionalSelecionada,
          unidade: lojaSelecionada?.nome,
        })
        .then((r) => r.data),
    enabled: visualizandoAnalise && !!lojaSelecionada?.nome,
  });

  const selectedInvestment = (historicoData || []).find(
    (item) =>
      item.mesNum === parseInt(mes, 10) && item.anoNum === parseInt(ano, 10),
  );

  const chamados = data?.data || [];

  const totalLaudos = chamados.reduce((s, c) => {
    const isLaudo =
      (c.segmento || "").toUpperCase() === "LAUDOS" ||
      (c.status || "").toUpperCase() === "LAUDOS";
    return s + (isLaudo ? parseFloat(c.valor || 0) : 0);
  }, 0);
  const totalPCI = chamados.reduce((s, c) => {
    const isPCI =
      (c.segmento || "").toUpperCase() === "SISTEMA_INCENDIO" ||
      (c.status || "").toUpperCase() === "PCI";
    return s + (isPCI ? parseFloat(c.valor || 0) : 0);
  }, 0);

  // Exclude PCI and Laudos from the operational maintenance data
  const chamadosOperacionais = chamados.filter((c) => {
    const isLaudo =
      (c.segmento || "").toUpperCase() === "LAUDOS" ||
      (c.status || "").toUpperCase() === "LAUDOS";
    const isPCI =
      (c.segmento || "").toUpperCase() === "SISTEMA_INCENDIO" ||
      (c.status || "").toUpperCase() === "PCI";
    return !isLaudo && !isPCI;
  });

  // Total OPEX do período completo (vindo do servidor via /chamados/resumo)
  // Garante que é a soma de TODOS os chamados do mês, não só da página atual
  const OPEX_STATUSES = ["FINALIZADO", "AGUARDANDO_OM_ENTREGA"];
  const investimentoSemLaudosEPci = parseFloat(resumoData?.total?.valor || 0);

  // Chamados operacionais que efetivamente compõem o OPEX do mês:
  // só FINALIZADO e AGUARDANDO_OM_ENTREGA (AGUARDANDO_APROVACAO fica fora),
  // mesma regra usada no total OPEX do servidor em /chamados/resumo.
  const chamadosOpex = chamadosOperacionais.filter((c) =>
    OPEX_STATUSES.includes(c.status),
  );

  // Para gráficos de análise, usa os chamados locais (carregados completos quando visualizandoAnalise)
  const totalFiltrado = chamadosOpex.reduce(
    (s, c) => s + parseFloat(c.valor || 0),
    0,
  );

  // ———————————————————————————————————————————————— Dados para Análise Gráfica da Loja ————————————————————————————————————————
  const chamadosPorSegmento = Object.values(
    chamadosOpex.reduce((acc, c) => {
      const seg = agruparSegmentoPareto(c.segmento || "DIVERSOS");
      if (!acc[seg]) acc[seg] = { segmento: seg, valor: 0, count: 0 };
      acc[seg].valor += parseFloat(c.valor || 0);
      acc[seg].count += 1;
      return acc;
    }, {}),
  ).sort((a, b) => b.valor - a.valor);

  const chamadosPorEmpresa = Object.values(
    chamadosOpex.reduce((acc, c) => {
      const emp = c.empresa || "Sem Empresa";
      if (!acc[emp]) acc[emp] = { empresa: emp, valor: 0 };
      acc[emp].valor += parseFloat(c.valor || 0);
      return acc;
    }, {}),
  )
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 10);

  let acumuladoPareto = 0;
  const chamadosParetoSegmentos = chamadosPorSegmento
    .filter((s) => s.valor > 0)
    .map((s) => {
      acumuladoPareto += s.valor;
      return {
        label: s.segmento,
        valor: s.valor,
        acumulado:
          totalFiltrado > 0
            ? Math.min((acumuladoPareto / totalFiltrado) * 100, 100)
            : 0,
      };
    });

  let acumuladoParetoEmp = 0;
  const chamadosParetoEmpresas = chamadosPorEmpresa
    .filter((e) => e.valor > 0)
    .map((e) => {
      acumuladoParetoEmp += e.valor;
      return {
        label: e.empresa,
        valor: e.valor,
        acumulado:
          totalFiltrado > 0
            ? Math.min((acumuladoParetoEmp / totalFiltrado) * 100, 100)
            : 0,
      };
    });

  const paretoData =
    paretoTipo === "segmentos"
      ? chamadosParetoSegmentos
      : chamadosParetoEmpresas;

  return (
    <div className="flex flex-col gap-6 animate-fade-in pb-10">
      {/* Cabeçalho de Controle e Seleção de Data */}
      <div className="card" style={{ padding: "16px 18px" }}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1
              style={{
                fontSize: "1.25rem",
                fontWeight: 700,
                color: "var(--color-text-primary)",
              }}
            >
              Controle Financeiro
            </h1>
            <p
              style={{
                fontSize: "0.875rem",
                color: "var(--color-text-muted)",
                marginTop: "4px",
              }}
            >
              Gerenciamento de gastos e chamados por loja
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <select
                className="select"
                style={{ minWidth: "150px" }}
                value={parseInt(mes)}
                onChange={(e) =>
                  setPeriodo(
                    `${ano}-${String(e.target.value).padStart(2, "0")}`,
                  )
                }
              >
                {[
                  "Janeiro",
                  "Fevereiro",
                  "Março",
                  "Abril",
                  "Maio",
                  "Junho",
                  "Julho",
                  "Agosto",
                  "Setembro",
                  "Outubro",
                  "Novembro",
                  "Dezembro",
                ].map((m, i) => (
                  <option key={i + 1} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <span
              style={{
                color: "var(--color-border)",
                fontSize: "1.2rem",
                lineHeight: 1,
              }}
            >
              |
            </span>
            <input
              type="number"
              className="input"
              style={{ width: "100px" }}
              value={parseInt(ano)}
              onChange={(e) =>
                setPeriodo(`${e.target.value}-${String(mes).padStart(2, "0")}`)
              }
              placeholder="Ano"
            />

            {["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR"].includes(usuario?.role) && (
              <button
                type="button"
                onClick={() => {
                  const params = new URLSearchParams();
                  if (mes) params.set("mes", String(parseInt(mes)));
                  if (ano) params.set("ano", String(parseInt(ano)));
                  if (regionalSelecionada) params.set("regiao", regionalSelecionada);
                  if (lojaSelecionada?.nome) params.set("unidade", lojaSelecionada.nome);
                  navigate(`/chamados/relatorio-ia?${params.toString()}`);
                }}
                className="btn btn-primary"
                style={{
                  fontWeight: 600,
                  fontSize: "0.8125rem",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 4px 12px rgba(14, 165, 233, 0.25)",
                  cursor: "pointer",
                }}
              >
                <Sparkles size={16} />
                <span>Analisar com IA</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ——— PAINEL EXECUTIVO ——— */}
      {hasDrilldown &&
        ["gerentes", "coordenadores", "regionais"].includes(etapa) && (
          <PainelExecutivo mes={mes} ano={ano} />
        )}

      {/* ——— Lista de Gerentes ——— */}
      {etapa === "gerentes" && hasDrilldown && (
        <div className="flex flex-col gap-6 animate-fade-in">
          <div>
            <h2
              style={{
                fontSize: "1.25rem",
                fontWeight: 700,
                color: "var(--color-text-primary)",
              }}
            >
              Gerentes Regionais
            </h2>
            <p
              style={{
                fontSize: "0.8125rem",
                color: "var(--color-text-muted)",
              }}
            >
              Selecione um gerente para visualizar a equipe de coordenadores
            </p>
          </div>
          {loadingGerentes ? (
            <div className="flex justify-center p-12">
              <Loader2
                className="animate-spin"
                style={{ color: "var(--color-brand-500)" }}
                size={32}
              />
            </div>
          ) : gerentesData?.length > 0 ? (
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              }}
            >
              {gerentesData
                .filter((u) => u.role === "GERENTE")
                .map((gerente) => (
                  <div
                    key={gerente.id}
                    className="card hover-scale pointer"
                    onClick={() => {
                      setGerenteSelecionado(gerente);
                      setEtapa("coordenadores");
                    }}
                    style={{ padding: "20px" }}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="flex items-center justify-center w-12 h-12 rounded-xl"
                        style={{
                          background: "var(--color-brand-100)",
                          color: "var(--color-brand-600)",
                        }}
                      >
                        <UserRound size={24} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3
                          style={{
                            fontWeight: 700,
                            color: "var(--color-text-primary)",
                            marginBottom: "4px",
                          }}
                        >
                          {gerente.nome}
                        </h3>
                        <p
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--color-text-muted)",
                          }}
                        >
                          <strong style={{ color: "var(--color-brand-400)" }}>
                            {splitRegions(gerente.regiao).length}
                          </strong>{" "}
                          regionais atreladas
                        </p>
                      </div>
                      <ChevronDown
                        size={18}
                        className="rotate-270"
                        style={{ color: "var(--color-text-muted)" }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div
              className="card text-center p-12"
              style={{ border: "1px dashed var(--color-border)" }}
            >
              <p style={{ color: "var(--color-text-muted)" }}>
                Nenhum gerente encontrado.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ——— Lista de Coordenadores ——— */}
      {etapa === "coordenadores" && hasDrilldown && (
        <div className="flex flex-col gap-6 animate-fade-in">
          <div className="flex items-center gap-3">
            {["ADMINISTRADOR", "DIRETOR"].includes(usuario?.role) && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEtapa("gerentes");
                  setGerenteSelecionado(null);
                }}
                style={{ padding: "8px" }}
              >
                <ChevronUp className="rotate-270" size={18} />
              </button>
            )}
            <div>
              <h2
                style={{
                  fontSize: "1.25rem",
                  fontWeight: 700,
                  color: "var(--color-text-primary)",
                }}
              >
                Coordenadores
              </h2>
              <p
                style={{
                  fontSize: "0.8125rem",
                  color: "var(--color-text-muted)",
                }}
              >
                {gerenteSelecionado
                  ? `Equipe de ${gerenteSelecionado.nome}`
                  : "Selecione um coordenador"}
              </p>
            </div>
          </div>
          {loadingCoordenadores ? (
            <div className="flex justify-center p-12">
              <Loader2
                className="animate-spin"
                style={{ color: "var(--color-brand-500)" }}
                size={32}
              />
            </div>
          ) : coordenadoresFiltrados.length > 0 ? (
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              }}
            >
              {coordenadoresFiltrados.map((coordenador) => (
                <div
                  key={coordenador.id}
                  className="card hover-scale pointer"
                  onClick={() => {
                    setCoordenadorSelecionado(coordenador);
                    setEtapa("regionais");
                  }}
                  style={{ padding: "20px" }}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="flex items-center justify-center w-12 h-12 rounded-xl"
                      style={{
                        background: "var(--color-surface-600)",
                        color: "var(--color-text-primary)",
                      }}
                    >
                      <UserRound size={24} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <h3
                        style={{
                          fontWeight: 700,
                          color: "var(--color-text-primary)",
                          marginBottom: "4px",
                        }}
                      >
                        {coordenador.nome}
                      </h3>
                      <p
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        <strong style={{ color: "var(--color-brand-400)" }}>
                          {splitRegions(coordenador.regiao).length}
                        </strong>{" "}
                        regionais
                      </p>
                    </div>
                    <ChevronDown
                      size={18}
                      className="rotate-270"
                      style={{ color: "var(--color-text-muted)" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="card text-center p-12"
              style={{ border: "1px dashed var(--color-border)" }}
            >
              <p style={{ color: "var(--color-text-muted)" }}>
                Nenhum coordenador encontrado.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ——— Lista de Regionais ——— */}
      {etapa === "regionais" && hasDrilldown && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 mb-2">
            {["ADMINISTRADOR", "DIRETOR", "GERENTE"].includes(
              usuario?.role,
            ) && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEtapa("coordenadores");
                  setCoordenadorSelecionado(null);
                }}
                style={{ padding: "8px" }}
              >
                <ChevronUp className="rotate-270" size={18} />
              </button>
            )}
            <h2
              style={{
                fontSize: "1.25rem",
                fontWeight: 700,
                color: "var(--color-text-primary)",
              }}
            >
              Regionais{" "}
              {coordenadorSelecionado
                ? `de ${coordenadorSelecionado.nome}`
                : ""}
            </h2>
          </div>
          <CorporativoRegioes
            onSelect={(r) => {
              setRegionalSelecionada(r);
              setEtapa("lojas");
            }}
            mes={mes}
            ano={ano}
            regioesContexto={regioesDoContexto}
          />
        </div>
      )}

      {/* ——— Lojas da Regional com Detalhes ——— */}
      {etapa === "lojas" && hasDrilldown && regionalSelecionada && (
        <div className="flex flex-col gap-8 animate-fade-in">
          <CorporativoRegiaoDetalhe
            regiao={regionalSelecionada}
            mes={mes}
            ano={ano}
            onBack={() => {
              setRegionalSelecionada(null);
              setEtapa("regionais");
            }}
          />

          <div>
            <h3
              style={{
                fontSize: "1.25rem",
                fontWeight: 700,
                marginBottom: "16px",
                color: "var(--color-text-primary)",
              }}
            >
              Lojas da Regional {regionalSelecionada}
            </h3>

            {loadingLojas ? (
              <div className="flex justify-center p-12">
                <Loader2
                  size={32}
                  className="animate-spin"
                  style={{ color: "var(--color-brand-500)" }}
                />
              </div>
            ) : lojasDaRegional.length === 0 ? (
              <div
                className="card text-center p-12"
                style={{ border: "1px dashed var(--color-border)" }}
              >
                <p style={{ color: "var(--color-text-muted)" }}>
                  Nenhuma loja encontrada para esta região.
                </p>
              </div>
            ) : (
              <div
                className="grid gap-4"
                style={{
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                }}
              >
                {lojasDaRegional
                  .sort((a, b) => a.nome.localeCompare(b.nome))
                  .map((loja) => (
                    <div
                      key={loja.unidade || loja.id}
                      className="card hover-scale pointer"
                      onClick={() => {
                        setLojaSelecionada(loja);
                        setEtapa("chamados");
                      }}
                      style={{ padding: "20px" }}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="flex items-center justify-center w-12 h-12 rounded-xl"
                          style={{
                            background: "var(--color-brand-100)",
                            color: "var(--color-brand-600)",
                          }}
                        >
                          <Store size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <h3
                            style={{
                              fontWeight: 700,
                              color: "var(--color-text-primary)",
                              marginBottom: "4px",
                            }}
                          >
                            {loja.nome}
                          </h3>
                          <p
                            style={{
                              fontSize: "0.75rem",
                              color: "var(--color-text-muted)",
                            }}
                          >
                            Unidade:{" "}
                            <strong
                              style={{ color: "var(--color-text-secondary)" }}
                            >
                              {loja.numero || loja.unidade || "S/N"}
                            </strong>
                          </p>
                        </div>
                        <ChevronRight
                          size={18}
                          style={{ color: "var(--color-text-muted)" }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ——— Tabela de Chamados da Loja ——— */}
      {etapa === "chamados" && !visualizandoAnalise && (
        <div className="flex flex-col gap-6 animate-fade-in">
          {(hasDrilldown || usuario?.role === "OPERACAO") && (
            <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
              <div className="flex items-center gap-3">
                {lojaSelecionada && !["GESTOR", "OPERACAO"].includes(usuario?.role) ? (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEtapa("lojas")}
                  >
                    <ArrowLeft size={18} /> Voltar para Lojas
                  </button>
                ) : regionalSelecionada ? (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEtapa("regionais")}
                  >
                    <ArrowLeft size={18} /> Voltar para Regionais
                  </button>
                ) : null}
                {lojaSelecionada && (
                  <h2
                    style={{
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Chamados: {lojaSelecionada.nome}
                  </h2>
                )}
                {!lojaSelecionada && regionalSelecionada && (
                  <h2
                    style={{
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: "var(--color-text-primary)",
                    }}
                  >
                    Chamados da Regional: {regionalSelecionada}
                  </h2>
                )}
              </div>

              {lojaSelecionada && (
                <button
                  className="btn btn-ghost"
                  onClick={() => setVisualizandoAnalise(true)}
                  style={{
                    gap: "6px",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface-700)",
                  }}
                >
                  <BarChart3
                    size={16}
                    style={{ color: "var(--color-brand-500)" }}
                  />{" "}
                  Análise Gráfica
                </button>
              )}
            </div>
          )}

          {/* ——— Barra de Ferramentas ——— */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 p-4 bg-surface-800 border border-border rounded-xl mb-1">
            {/* ── Filtros ── */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
              {/* Busca */}
              <div className="relative w-full sm:flex-1 min-w-74">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  className="input pl-9! w-full placeholder:text-muted placeholder:opacity-60"
                  placeholder="Buscar empresa ou chamado..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>

              {/* Selects */}
              <div className="flex gap-2 shrink-0">
                <select
                  className="select w-42 min-w-36"
                  value={filtros.status}
                  onChange={(e) =>
                    setFiltros((f) => ({ ...f, status: e.target.value }))
                  }
                >
                  <option value="">Todos Status</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>

                <select
                  className="select w-42 min-w-36"
                  value={filtros.segmento}
                  onChange={(e) =>
                    setFiltros((f) => ({ ...f, segmento: e.target.value }))
                  }
                >
                  <option value="">Todos Segmentos</option>
                  {SEGMENTOS.map((s) => (
                    <option key={s} value={s}>
                      {s
                        .split("_")
                        .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
                        .join(" ")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* ── Resumo + Botões ── */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex items-center gap-3 shrink-0 flex-1">
                <div className="flex flex-col mx-1.5 shrink-0">
                  <span className="text-[0.875rem] text-muted uppercase font-bold tracking-wide whitespace-nowrap">
                    Investimento (OPEX)
                  </span>
                  <span
                    className="text-base font-extrabold text-brand-400 leading-none whitespace-nowrap"
                    title="Soma apenas chamados Finalizados e Ag. OM/Entrega"
                  >
                    {fmt(investimentoSemLaudosEPci)}
                  </span>
                  <span style={{ fontSize: "0.65rem", color: "var(--color-text-muted)", marginTop: "2px" }}>
                    Finalizado + Ag. OM
                  </span>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <div>
                    <div className="text-[0.875rem] text-muted whitespace-nowrap">
                      Laudos
                    </div>
                    <div className="text-sm font-bold text-[#a78bfa] whitespace-nowrap">
                      {fmt(totalLaudos)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[0.875rem] text-muted whitespace-nowrap">
                      PCI
                    </div>
                    <div className="text-sm font-bold text-[#e2670f] whitespace-nowrap">
                      {fmt(totalPCI)}
                    </div>
                  </div>
                </div>
              </div>

            <div className="w-px h-8 bg-border shrink-0 hidden [@media(max-width:1023px)]:hidden sm:block" />

              {/* ── Botão Exportar ── */}
              <ExportarChamados chamados={chamados} mes={mes} ano={ano} />

              {canWrite && (
                <button
                  className="btn btn-primary h-9.5 px-4 text-sm whitespace-nowrap shrink-0 w-full sm:w-auto"
                  style={{ boxShadow: "0 4px 12px rgba(14, 165, 233, 0.2)" }}
                  onClick={() => setModal("novo")}
                >
                  <Plus size={15} />
                  Novo Chamado
                </button>
              )}
            </div>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ whiteSpace: "nowrap" }}>Abertura</th>
                  <th>Solicitação</th>
                  <th>Chamado</th>
                  <th>Segmento</th>
                  <th>Empresa</th>
                  <th>Descrição</th>
                  <th>Orçamento</th>
                  <th style={{ whiteSpace: "nowrap" }}>Mau Uso</th>
                  <th style={{ whiteSpace: "nowrap" }}>Aprovação</th>
                  <th>OM</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th style={{ width: "100px" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={10}>
                      <div className="flex justify-center py-8">
                        <Loader2
                          size={22}
                          className="animate-spin"
                          style={{ color: "var(--color-brand-500)" }}
                        />
                      </div>
                    </td>
                  </tr>
                ) : chamados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      style={{
                        textAlign: "center",
                        color: "var(--color-text-muted)",
                        padding: "2rem",
                      }}
                    >
                      Nenhum chamado encontrado nesta loja
                    </td>
                  </tr>
                ) : (
                  chamados.map((c) => (
                    <tr key={c.id}>
                      <td style={{ whiteSpace: "nowrap", fontSize: "0.75rem" }}>
                        {c.dataAbertura
                          ? format(new Date(c.dataAbertura), "dd/MM/yy")
                          : "-"}
                      </td>
                      <td
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--color-text-secondary)",
                        }}
                      >
                        {c.solicitacao || "-"}
                      </td>
                      <td
                        style={{
                          fontWeight: 600,
                          fontSize: "0.75rem",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.numeroChamado}
                      </td>
                      <td>
                        <span
                          className="badge badge-brand"
                          style={{ fontSize: "0.65rem", whiteSpace: "nowrap" }}
                        >
                          {c.segmento
                            ?.split("_")
                            .map(
                              (word) =>
                                word.charAt(0) + word.slice(1).toLowerCase(),
                            )
                            .join(" ")}
                        </span>
                      </td>
                      <td
                        style={{
                          fontSize: "0.75rem",
                          maxWidth: "120px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.empresa}
                      </td>
                      <td
                        style={{
                          fontSize: "0.75rem",
                          maxWidth: "180px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                        title={c.descricao}
                      >
                        {c.descricao}
                      </td>
                      <td
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {c.numeroOrcamento || "-"}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        {c.mauUso ? (
                          <span
                            className="badge badge-danger"
                            style={{ fontSize: "0.65rem" }}
                          >
                            Sim
                          </span>
                        ) : (
                          <span
                            style={{
                              color: "var(--color-text-muted)",
                              fontSize: "0.75rem",
                            }}
                          >
                            Não
                          </span>
                        )}
                      </td>
                      <td
                        style={{
                          whiteSpace: "nowrap",
                          fontSize: "0.75rem",
                          color: "var(--color-text-secondary)",
                        }}
                      >
                        {c.dataAprovacao
                          ? format(new Date(c.dataAprovacao), "dd/MM/yy")
                          : "-"}
                      </td>
                      <td style={{ fontSize: "0.75rem", fontWeight: 500 }}>
                        {c.numeroOM || "-"}
                      </td>
                      <td
                        style={{
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          color: "var(--color-success)",
                          fontSize: "0.75rem",
                        }}
                      >
                        {fmt(c.valor)}
                      </td>
                      <td>
                        <span
                          className={`badge ${STATUS_BADGE[c.status]}`}
                          style={{ fontSize: "0.65rem", whiteSpace: "nowrap" }}
                        >
                          {STATUS_LABEL[c.status]}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setChamadoVisualizacao(c)}
                            style={{ padding: "2px" }}
                            title="Visualizar chamado"
                            aria-label={`Visualizar chamado ${c.numeroChamado}`}
                          >
                            <Eye size={14} />
                          </button>
                          {canWrite ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setModal(c)}
                                style={{ padding: "2px" }}
                                title="Editar chamado"
                                aria-label={`Editar chamado ${c.numeroChamado}`}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => {
                                  if (confirm("Remover chamado?"))
                                    remover.mutate(c.id);
                                }}
                                style={{
                                  padding: "2px",
                                  color: "var(--color-danger)",
                                }}
                                title="Excluir chamado"
                                aria-label={`Excluir chamado ${c.numeroChamado}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Paginacao
            paginaAtual={page}
            totalPaginas={data?.meta?.pages || 1}
            onMudar={setPage}
          />
        </div>
      )}

      {/* ——— Análise Gráfica da Loja ——— */}
      {etapa === "chamados" && visualizandoAnalise && lojaSelecionada && (
        <div className="flex flex-col gap-6 animate-fade-in">
          <div className="flex items-center gap-3">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setVisualizandoAnalise(false)}
            >
              <ArrowLeft size={18} /> Voltar para Planilha
            </button>
            <h2
              style={{
                fontSize: "1.25rem",
                fontWeight: 700,
                color: "var(--color-text-primary)",
              }}
            >
              Análise Gráfica: {lojaSelecionada.nome}
            </h2>
          </div>

          {/* KPI Cards */}
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            }}
          >
            <div
              className="card"
              style={{
                padding: "18px",
                borderLeft: "4px solid var(--color-brand-500)",
              }}
            >
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--color-text-muted)",
                  marginBottom: "6px",
                  textTransform: "uppercase",
                  fontWeight: 600,
                }}
              >
                Total do Mês
              </p>
              <span
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "var(--color-text-primary)",
                }}
              >
                {fmt(totalFiltrado)}
              </span>
            </div>
            <div
              className="card"
              style={{
                padding: "18px",
                borderLeft: "4px solid var(--color-warning)",
              }}
            >
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--color-text-muted)",
                  marginBottom: "6px",
                  textTransform: "uppercase",
                  fontWeight: 600,
                }}
              >
                Chamados
              </p>
              <span
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "var(--color-text-primary)",
                }}
              >
                {chamadosOpex.length}
              </span>
            </div>
            <div
              className="card"
              style={{
                padding: "18px",
                borderLeft: "4px solid var(--color-success)",
              }}
            >
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--color-text-muted)",
                  marginBottom: "6px",
                  textTransform: "uppercase",
                  fontWeight: 600,
                }}
              >
                Ticket Médio
              </p>
              <span
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "var(--color-text-primary)",
                }}
              >
                {fmt(chamadosOpex.length > 0 ? totalFiltrado / chamadosOpex.length : 0)}
              </span>
            </div>
            <div
              className="card"
              style={{
                padding: "18px",
                borderLeft: "4px solid var(--color-danger)",
              }}
            >
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--color-text-muted)",
                  marginBottom: "6px",
                  textTransform: "uppercase",
                  fontWeight: 600,
                }}
              >
                Mau Uso
              </p>
              <span
                style={{
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  color: "var(--color-danger)",
                }}
              >
                {chamadosOpex.filter((c) => c.mauUso).length}
              </span>
            </div>
            {selectedInvestment?.valorLAUDOS > 0 && (
              <div
                className="card"
                style={{
                  padding: "18px",
                  borderLeft: "4px solid #a78bfa",
                }}
              >
                <p
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--color-text-muted)",
                    marginBottom: "6px",
                    textTransform: "uppercase",
                    fontWeight: 600,
                  }}
                >
                  Laudos
                </p>
                <span
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: 800,
                    color: "var(--color-text-primary)",
                  }}
                >
                  {fmt(selectedInvestment.valorLAUDOS)}
                </span>
              </div>
            )}
            {selectedInvestment?.valorPCI > 0 && (
              <div
                className="card"
                style={{
                  padding: "18px",
                  borderLeft: "4px solid #e2670f",
                }}
              >
                <p
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--color-text-muted)",
                    marginBottom: "6px",
                    textTransform: "uppercase",
                    fontWeight: 600,
                  }}
                >
                  PCI
                </p>
                <span
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: 800,
                    color: "var(--color-text-primary)",
                  }}
                >
                  {fmt(selectedInvestment.valorPCI)}
                </span>
              </div>
            )}
          </div>

          <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
            {/* Evolução Mensal */}
            <AnaliseLojaHistorico
              historico={historicoData}
              isLoading={historicoLoading}
              height={260}
            />

            {/* Top Empresas */}
            <div className="card">
              <h3
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: "var(--color-text-primary)",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Trophy size={16} style={{ color: "var(--color-brand-500)" }} />
                Top 10 Empresas (Fornecedores)
              </h3>
              <div style={{ height: "320px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chamadosPorEmpresa}
                    layout="vertical"
                    margin={{ left: 10, right: 30 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--color-border)"
                    />
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="empresa"
                      type="category"
                      width={110}
                      tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                    />
                    <Tooltip
                      content={<TooltipCustom />}
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    />
                    <Bar
                      dataKey="valor"
                      fill="var(--color-brand-600)"
                      radius={[0, 4, 4, 0]}
                      barSize={18}
                      name="Gasto"
                    >
                      {chamadosPorEmpresa.map((_, i) => (
                        <Cell
                          key={i}
                          fill={CORES[(i + 4) % CORES.length]}
                          fillOpacity={0.9}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Pareto de Segmentos / Empresas */}
          {paretoData.length > 0 && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Tag size={18} style={{ color: "var(--color-brand-600)" }} />
                  <div className="flex items-center gap-2">
                    <h3
                      style={{
                        fontSize: "1rem",
                        fontWeight: 700,
                        color: "var(--color-text-primary)",
                      }}
                    >
                      Análise de Pareto:{" "}
                      {paretoTipo === "segmentos" ? "Segmentos" : "Empresas"}
                    </h3>
                    <div
                      style={{
                        position: "relative",
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{
                          padding: 0,
                          minWidth: "auto",
                          width: "20px",
                          height: "20px",
                          borderRadius: "50%",
                          color: "var(--color-text-muted)",
                        }}
                        onMouseEnter={() => setParetoHelpOpen(true)}
                        onMouseLeave={() => setParetoHelpOpen(false)}
                      >
                        <CircleHelp
                          size={14}
                          style={{ color: "var(--color-warning)" }}
                        />
                      </button>
                      {paretoHelpOpen && (
                        <div
                          style={{
                            position: "absolute",
                            bottom: "calc(100% + 8px)",
                            left: "65%",
                            transform: "translateX(-65%)",
                            width: "260px",
                            padding: "10px 12px",
                            borderRadius: "10px",
                            background: "var(--color-surface-700)",
                            border: "1px solid var(--color-border)",
                            color: "var(--color-text-secondary)",
                            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
                            lineHeight: 1.4,
                            zIndex: 50,
                            fontSize: "0.75rem",
                          }}
                        >
                          <p
                            style={{
                              fontWeight: 700,
                              color: "var(--color-brand-400)",
                              marginBottom: "4px",
                            }}
                          >
                            O que é a Análise de Pareto?
                          </p>
                          Indica que aproximadamente 80% dos custos costumam vir
                          de apenas 20% das causas (
                          {paretoTipo === "segmentos"
                            ? "Segmentos"
                            : "Empresas"}
                          ). As barras mostram o valor individual e a linha
                          vermelha o impacto acumulado.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <select
                  className="select"
                  style={{
                    width: "auto",
                    height: "32px",
                    padding: "0 10px",
                    fontSize: "0.75rem",
                  }}
                  value={paretoTipo}
                  onChange={(e) => setParetoTipo(e.target.value)}
                >
                  <option value="segmentos">Por Segmento</option>
                  <option value="empresas">Por Empresa</option>
                </select>
              </div>

              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart
                  data={paretoData}
                  margin={{ top: 20, right: 30, bottom: 55, left: 10 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--color-border)"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                    angle={-40}
                    height={70}
                    interval={0}
                    textAnchor="end"
                  />
                  <YAxis
                    yAxisId="left"
                    tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
                    tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: "var(--color-danger)" }}
                    domain={[0, 100]}
                  />
                  <Tooltip content={<TooltipCustom />} />
                  <Bar
                    yAxisId="left"
                    dataKey="valor"
                    radius={[4, 4, 0, 0]}
                    name="Custo"
                    barSize={40}
                  >
                    {paretoData?.map((_, i) => (
                      <Cell key={i} fill={CORES[i % CORES.length]} />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="acumulado"
                    stroke="var(--color-danger)"
                    strokeWidth={3}
                    dot={{ r: 3, fill: "var(--color-danger)", strokeWidth: 2 }}
                    activeDot={{ r: 5 }}
                    name="% Acumulada"
                  />
                </ComposedChart>
              </ResponsiveContainer>
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--color-text-muted)",
                  marginTop: "10px",
                  textAlign: "center",
                }}
              >
                * A linha vermelha indica o percentual acumulado em relação ao
                gasto total da loja no mês.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Modal de Detalhes */}
      {modal && (
        <ChamadoModal
          chamado={modal === "novo" ? null : modal}
          onClose={() => setModal(null)}
        />
      )}

      {chamadoVisualizacao && (
        <ChamadoDetalhesModal
          chamado={chamadoVisualizacao}
          onClose={() => setChamadoVisualizacao(null)}
        />
      )}

      {/* Modal de Análise com Inteligência Artificial (Gemini) */}
      {modalIa && (
        <AnaliseIaModal
          onClose={() => setModalIa(false)}
          mesInicial={parseInt(mes)}
          anoInicial={parseInt(ano)}
          regiaoInicial={regionalSelecionada}
          lojaInicial={lojaSelecionada}
        />
      )}
    </div>
  );
}
