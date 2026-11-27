export interface PermissionGroup {
  module: string;
  label: string;
  permissions: string[];
}

const MODULE_LABELS: Record<string, string> = {
  pos: "Point of Sale (POS)",
  audit_logs: "Audit Logs",
  cash_register: "Cash Register",
};

export function formatModuleLabel(moduleKey: string): string {
  if (MODULE_LABELS[moduleKey]) {
    return MODULE_LABELS[moduleKey];
  }

  return moduleKey
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatPermissionAction(perm: string): string {
  const parts = perm.split(".");
  const action = parts.length > 1 ? parts.slice(1).join(" ") : perm;

  return action
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function groupPermissionsByModule(permissions: string[]): PermissionGroup[] {
  const map = new Map<string, string[]>();

  for (const perm of permissions) {
    const [moduleKey = "general"] = perm.split(".");
    const list = map.get(moduleKey);
    if (list) {
      list.push(perm);
    } else {
      map.set(moduleKey, [perm]);
    }
  }

  return Array.from(map.entries()).map(([moduleKey, perms]) => ({
    module: moduleKey,
    label: formatModuleLabel(moduleKey),
    permissions: perms,
  }));
}
