import {
  Briefcase,
  LayoutDashboard,
  Presentation,
  Users,
  Wallet,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export type ModuleId =
  | "overview"
  | "commercial"
  | "clients"
  | "automations"
  | "financial"
  | "diagnostic";

export interface NavItem {
  id: ModuleId;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
  { id: "commercial", label: "Comercial", icon: Briefcase },
  { id: "clients", label: "Clientes e Resultados", icon: Users },
  { id: "automations", label: "Automações", icon: Workflow },
  { id: "financial", label: "Financeiro", icon: Wallet },
  { id: "diagnostic", label: "Diagnóstico", icon: Presentation },
];

export const BRAND_SLOGAN = "AUTOMAÇÃO QUE DEVOLVE TEMPO";
