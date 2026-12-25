// src/components/layout/Sidebar.jsx
import { NavLink } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  DollarSign,
  Package,
  Building2,
  Users,
  Wrench,
  X,
  ClipboardCheck,
  Settings,
  Store,
  Boxes,
  History,
  Activity,
  HelpCircle,
  Target,
  Sparkles,
  Cpu,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

const NAV = [
  {
    to: "/dashboard",
    icon: LayoutDashboard,
    label: "Dashboard",
    roles: [
      "ADMINISTRADOR",
      "DIRETOR",
      "GERENTE",
      "COORDENADOR",
      "GESTOR",
      "OPERACAO",
      "TECNICO",
    ],
  },
  {
    to: "/tarefas",
    icon: ClipboardList,
    label: "Tarefas",
    roles: [
      "ADMINISTRADOR",
      "DIRETOR",
      "GERENTE",
      "COORDENADOR",
      "GESTOR",
      "OPERACAO",
      "TECNICO",
    ],
  },
  {
    to: "/checklists",
    icon: ClipboardCheck,
    label: "Checklists",
    roles: ["GESTOR"],
  },
  {
    to: "/checklists-consolidado",
    icon: ClipboardCheck,
    label: "Checklists",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR"],
  },
  {
    to: "/chamados",
    icon: DollarSign,
    label: "Controle Financeiro",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR", "OPERACAO"],
  },
  {
    to: "/metas",
    icon: Target,
    label: "Metas Orçamentárias",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR"],
  },
  {
    to: "/estoque",
    icon: Package,
    label: "Estoque",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR"],
  },
  {
    to: "/ativos",
    icon: Boxes,
    label: "Ativos da Loja",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR"],
  },
  {
    to: "/infraestrutura/rotinas",
    icon: Activity,
    label: "Rotinas de Infra.",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR"],
  },
  {
    to: "/iot",
    icon: Cpu,
    label: "IoT",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR"],
  },
  {
    to: "/fornecedores",
    icon: Building2,
    label: "Fornecedores",
    roles: ["ADMINISTRADOR", "DIRETOR", "GERENTE", "COORDENADOR", "GESTOR", "OPERACAO"],
  },
  {
    to: "/usuarios",
    icon: Users,
    label: "Usuários",
    roles: ["ADMINISTRADOR", "DIRETOR"],
  },
  {
    to: "/lojas",
    icon: Store,
    label: "Lojas",
    roles: ["ADMINISTRADOR", "DIRETOR"],
  },
  {
    to: "/admin/logs",
    icon: History,
    label: "Auditoria (Logs)",
    roles: ["ADMINISTRADOR"],
  },

];

export default function Sidebar({ open, onClose }) {
  const { usuario } = useAuth();
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1023px)");
    setIsSmallScreen(mediaQuery.matches);

    const handleChange = (e) => setIsSmallScreen(e.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const itensVisiveis = NAV.filter((item) =>
    item.roles.includes(usuario?.role),
  );
  const compact = !open && !isSmallScreen;

  const handleNavClick = () => {
    if (isSmallScreen) {
      onClose();
    }
  };

  return (
    <aside
      className={`flex flex-col shrink-0 transition-all duration-200 z-30 ${compact ? "sidebar-compact" : ""}`}
      style={{
        width: open ? "240px" : compact ? "64px" : "0px",
        minWidth: open ? "240px" : compact ? "64px" : "0px",
        background: "var(--color-surface-800)",
        borderRight: "1px solid var(--color-border)",
        overflow: "hidden",
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center justify-between px-4 py-4"
        style={{
          borderBottom: "1px solid var(--color-border)",
          minHeight: "60px",
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center w-8 h-8 rounded-lg"
            style={{ background: "var(--color-brand-600)" }}
          >
            <Wrench size={16} color="#fff" />
          </div>
          <div className="sidebar-brand-copy" style={{ minWidth: 0, maxWidth: "140px" }}>
            <div
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--color-text-primary)",
                lineHeight: 1.2,
                whiteSpace: "nowrap",
              }}
            >
              Manutenção
            </div>
            <div
              style={{
                fontSize: "0.6875rem",
                color: "var(--color-text-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
              title={usuario?.email}
            >
              {usuario?.email}
            </div>
          </div>
        </div>
        <button
          className="btn-ghost btn-sm lg:hidden"
          onClick={onClose}
          style={{ padding: "4px" }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-3 flex flex-col gap-0.5 overflow-y-auto">
        {itensVisiveis.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={handleNavClick}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            style={{ whiteSpace: "nowrap" }}
            title={compact ? label : undefined}
            aria-label={compact ? label : undefined}
          >
            <Icon size={17} className="nav-icon shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Perfil do usuário */}
      <div
        className="px-3 py-3"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <NavLink
          to="/configuracoes"
          onClick={handleNavClick}
          className={({ isActive }) =>
            `sidebar-profile w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg group transition-colors nav-item ${isActive ? "active" : ""}`
          }
          style={{
            background: "var(--color-surface-700)",
            border: "none",
            cursor: "pointer",
            textAlign: "left",
            textDecoration: "none",
          }}
          title="Configurações"
        >
          <div
            className="flex items-center justify-center w-8 h-8 rounded-full shrink-0"
            style={{
              background: "var(--color-brand-600)",
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "#fff",
            }}
          >
            {usuario?.nome?.charAt(0).toUpperCase()}
          </div>
          <div className="overflow-hidden flex-1">
            <div
              style={{
                fontSize: "0.8125rem",
                fontWeight: 600,
                color: "var(--color-text-primary)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {usuario?.nome}
            </div>
            <div
              style={{
                fontSize: "0.6875rem",
                color: "var(--color-text-muted)",
                whiteSpace: "nowrap",
              }}
            >
              {usuario?.role}
            </div>
          </div>
          <Settings
            size={14}
            style={{ color: "var(--color-text-muted)", flexShrink: 0 }}
          />
        </NavLink>
      </div>
    </aside>
  );
}
