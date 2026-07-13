import type { BusinessType } from "@/lib/onboarding-store";
import type { LucideIcon } from "lucide-react";
import { Coffee, HelpCircle, Truck, UtensilsCrossed, Wine } from "lucide-react";

export type CountryOption = {
  code: string;
  label: string;
  currency: string;
  timezone: string;
};

/** República Dominicana primero, luego LATAM. */
export const ONBOARDING_COUNTRIES: CountryOption[] = [
  { code: "DO", label: "República Dominicana", currency: "DOP", timezone: "America/Santo_Domingo" },
  { code: "AR", label: "Argentina", currency: "ARS", timezone: "America/Argentina/Buenos_Aires" },
  { code: "BO", label: "Bolivia", currency: "BOB", timezone: "America/La_Paz" },
  { code: "BR", label: "Brasil", currency: "BRL", timezone: "America/Sao_Paulo" },
  { code: "CL", label: "Chile", currency: "CLP", timezone: "America/Santiago" },
  { code: "CO", label: "Colombia", currency: "COP", timezone: "America/Bogota" },
  { code: "CR", label: "Costa Rica", currency: "CRC", timezone: "America/Costa_Rica" },
  { code: "CU", label: "Cuba", currency: "USD", timezone: "America/Havana" },
  { code: "EC", label: "Ecuador", currency: "USD", timezone: "America/Guayaquil" },
  { code: "SV", label: "El Salvador", currency: "USD", timezone: "America/El_Salvador" },
  { code: "GT", label: "Guatemala", currency: "GTQ", timezone: "America/Guatemala" },
  { code: "HN", label: "Honduras", currency: "HNL", timezone: "America/Tegucigalpa" },
  { code: "MX", label: "México", currency: "MXN", timezone: "America/Mexico_City" },
  { code: "NI", label: "Nicaragua", currency: "NIO", timezone: "America/Managua" },
  { code: "PA", label: "Panamá", currency: "PAB", timezone: "America/Panama" },
  { code: "PY", label: "Paraguay", currency: "PYG", timezone: "America/Asuncion" },
  { code: "PE", label: "Perú", currency: "PEN", timezone: "America/Lima" },
  { code: "PR", label: "Puerto Rico", currency: "USD", timezone: "America/Puerto_Rico" },
  { code: "UY", label: "Uruguay", currency: "UYU", timezone: "America/Montevideo" },
  { code: "VE", label: "Venezuela", currency: "VES", timezone: "America/Caracas" },
];

export type BusinessTypeOption = {
  value: BusinessType;
  label: string;
  icon: LucideIcon;
};

export const BUSINESS_TYPE_OPTIONS: BusinessTypeOption[] = [
  { value: "restaurant", label: "Restaurante", icon: UtensilsCrossed },
  { value: "cafe", label: "Cafetería", icon: Coffee },
  { value: "bar", label: "Bar", icon: Wine },
  { value: "food_truck", label: "Food Truck", icon: Truck },
  { value: "other", label: "Otro", icon: HelpCircle },
];

export const STEP_TITLES = ["Bienvenida", "Tu negocio", "Primera sucursal", "Tu equipo", "Todo listo"];

export const TEAM_ROLE_LABELS: Record<"admin" | "cashier" | "waiter", string> = {
  admin: "Administrador",
  cashier: "Cajero",
  waiter: "Mesero",
};
