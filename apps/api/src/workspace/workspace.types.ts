export type TenantNotificationSettings = {
  stockAlerts?: boolean;
  reservationReminders?: boolean;
  dailySummary?: boolean;
};

export type TenantSettings = {
  currency?: string;
  timezone?: string;
  notifications?: TenantNotificationSettings;
};

export type BranchSettings = {
  taxRate?: number;
};

export function asTenantSettings(value: unknown): TenantSettings {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  return value as TenantSettings;
}

export function mergeTenantSettings(current: unknown, patch: TenantSettings): TenantSettings {
  const base = asTenantSettings(current);
  return {
    ...base,
    ...patch,
    notifications: {
      ...base.notifications,
      ...patch.notifications,
    },
  };
}

export function asBranchSettings(value: unknown): BranchSettings {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  return value as BranchSettings;
}

export function mergeBranchSettings(current: unknown, patch: BranchSettings): BranchSettings {
  const base = asBranchSettings(current);
  return { ...base, ...patch };
}
