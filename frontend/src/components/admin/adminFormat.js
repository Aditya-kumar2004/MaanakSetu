export const ROLE_DISPLAY_LABELS = {
  BUSINESS: "Business",
  OFFICER: "Officer (LMO)",
  GATC: "GATC",
  CONTROLLER: "Controller",
  ADMIN: "Admin",
};

export const STATUS_DISPLAY_LABELS = {
  ACTIVE: "Active",
  PENDING: "Pending",
  SUSPENDED: "Suspended",
  OPEN: "Open",
  IN_REVIEW: "In Review",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  PUBLISHED: "Published",
  DRAFT: "Draft",
  INACTIVE: "Inactive",
  REPLIED: "Replied",
};

const ACTION_DISPLAY_LABELS = {
  SEED_ADMIN: "System Setup",
  CREATE_USER: "Staff Created",
  CREATE_BUSINESS: "Business Added",
  SUSPEND_USER: "Account Suspended",
  ACTIVATE_USER: "Account Activated",
  RESET_USER_PASSWORD: "Password Reset",
  CHANGE_PASSWORD: "Password Updated",
  UPDATE_PROFILE: "Profile Updated",
  UPDATE_ADMIN_SETTINGS: "Settings Updated",
  CREATE_TEST_CENTRE: "Test Centre Added",
  UPDATE_TEST_CENTRE: "Test Centre Updated",
  UPDATE_GRIEVANCE_STATUS: "Grievance Updated",
  REPLY_CONTACT_MESSAGE: "Reply Sent",
  EXPORT_REPORT: "Report Exported",
  CREATE_NOTICE: "Notice Created",
  UPDATE_NOTICE: "Notice Updated",
  PUBLISH_NOTICE: "Notice Published",
  UNPUBLISH_NOTICE: "Notice Unpublished",
  DELETE_NOTICE: "Notice Removed",
};

const ENTITY_DISPLAY_LABELS = {
  USER: "User Account",
  BUSINESS: "Business Entity",
  TEST_CENTRE: "Test Centre",
  GRIEVANCE: "Grievance",
  CONTACT_MESSAGE: "Contact Enquiry",
  REPORT: "Report",
  NOTICE: "Notice",
  SYSTEM: "System",
};

export function formatAuditActionLabel(action) {
  const key = String(action || "").toUpperCase();
  if (ACTION_DISPLAY_LABELS[key]) return ACTION_DISPLAY_LABELS[key];
  return formatMetadataKey(key.toLowerCase());
}

export function formatEntityLabel(entityType, entityId) {
  const key = String(entityType || "").toUpperCase();
  const base = ENTITY_DISPLAY_LABELS[key] || entityType || "Record";
  if (entityId === undefined || entityId === null || entityId === "") return base;
  return `${base} (ID: ${entityId})`;
}

export function formatEntityCategory(entityType) {
  const key = String(entityType || "").toUpperCase();
  return ENTITY_DISPLAY_LABELS[key] || entityType || "Record";
}

function formatMetadataKey(key) {
  return String(key || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const VALUE_FRIENDLY_LABELS = {
  "seed:admin": "Initial Administrator Setup",
  system_bootstrap: "Initial Administrator Setup",
};

export function formatMetadataEntries(metadata) {
  if (!metadata || typeof metadata !== "object") return [];
  return Object.entries(metadata)
    .filter(([, val]) => val !== null && val !== undefined && val !== "")
    .map(([key, val]) => {
      const strVal = typeof val === "object" ? JSON.stringify(val) : String(val);
      return {
        key,
        label: key === "source" ? "Provisioning Method" : formatMetadataKey(key),
        value:
          typeof val === "object"
            ? strVal
            : VALUE_FRIENDLY_LABELS[strVal] ||
              ROLE_DISPLAY_LABELS[strVal] ||
              STATUS_DISPLAY_LABELS[strVal] ||
              strVal,
      };
    });
}

export function formatAuditSummary(log) {
  const action = String(log?.action || "").toUpperCase();
  const m = log?.metadata && typeof log.metadata === "object" ? log.metadata : {};
  const entityTag = formatEntityLabel(log?.entityType, log?.entityId);

  switch (action) {
    case "SEED_ADMIN":
      return m.email
        ? `Initialized primary Administrator account (${m.email})`
        : "Initialized primary Administrator account";
    case "CREATE_USER":
      return `Created ${ROLE_DISPLAY_LABELS[m.role] || m.role || "Staff"} account: ${m.email || m.employeeId || entityTag}`;
    case "CREATE_BUSINESS":
      return `Registered business "${m.businessName || entityTag}"${m.ownerEmail ? ` (${m.ownerEmail})` : ""}`;
    case "SUSPEND_USER":
      return `Suspended ${m.email || entityTag}${m.reason ? ` — ${m.reason}` : ""}`;
    case "ACTIVATE_USER":
      return `Activated ${m.email || entityTag}${m.reason ? ` — ${m.reason}` : ""}`;
    case "RESET_USER_PASSWORD":
      return `Issued temporary password for ${m.email || entityTag}`;
    case "CHANGE_PASSWORD":
      return "Updated account password";
    case "UPDATE_PROFILE":
      return `Updated personal & official profile${m.fullName ? ` (${m.fullName})` : ""}`;
    case "UPDATE_ADMIN_SETTINGS":
      return "Updated Admin Dashboard operational settings";
    case "CREATE_TEST_CENTRE":
      return `Added test centre "${m.name || entityTag}"${m.licenceNumber ? ` (${m.licenceNumber})` : ""}`;
    case "UPDATE_TEST_CENTRE":
      return `Updated test centre "${m.name || entityTag}"${m.status ? ` (${STATUS_DISPLAY_LABELS[m.status] || m.status})` : ""}`;
    case "UPDATE_GRIEVANCE_STATUS":
      return `Status changed: ${STATUS_DISPLAY_LABELS[m.oldStatus] || m.oldStatus || "—"} → ${STATUS_DISPLAY_LABELS[m.newStatus] || m.newStatus || "—"}${m.referenceCode ? ` (${m.referenceCode})` : ""}`;
    case "REPLY_CONTACT_MESSAGE":
      return `Replied to ${m.referenceCode || entityTag}${m.recipientEmail ? ` (${m.recipientEmail})` : ""}`;
    case "EXPORT_REPORT":
      return `Exported ${String(m.type || "portal").toUpperCase()} CSV (${m.rowCount ?? 0} rows)`;
    case "CREATE_NOTICE":
      return `Created notice "${m.title || entityTag}"`;
    case "UPDATE_NOTICE":
      return `Updated notice "${m.title || entityTag}"`;
    case "PUBLISH_NOTICE":
      return `Published notice: "${m.title || entityTag}"`;
    case "UNPUBLISH_NOTICE":
      return `Unpublished notice: "${m.title || entityTag}"`;
    case "DELETE_NOTICE":
      return `Removed notice "${m.title || entityTag}"`;
    default: {
      const entries = formatMetadataEntries(m);
      if (entries.length === 0) return entityTag;
      return entries.map((e) => `${e.label}: ${e.value}`).join(" • ");
    }
  }
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

export function formatShortDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}

export function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatMonthlyTrend(thisMonth = 0, lastMonth = 0, thisMonthLabel = "This Month") {
  const cur = Number(thisMonth) || 0;
  const prev = Number(lastMonth) || 0;
  if (prev > 0) {
    const pct = ((cur - prev) / prev) * 100;
    const rounded = Math.abs(pct).toFixed(1);
    if (pct > 0) return { text: `↑ +${rounded}% (${thisMonthLabel})`, tone: "up" };
    if (pct < 0) return { text: `↓ -${rounded}% (${thisMonthLabel})`, tone: "down" };
    return { text: `— 0.0% (${thisMonthLabel})`, tone: "flat" };
  }
  if (cur > 0) {
    return { text: `↑ +${cur} (${thisMonthLabel})`, tone: "up" };
  }
  return { text: `— 0 (${thisMonthLabel})`, tone: "flat" };
}

export function formatTemplate(template, values) {
  return Object.entries(values).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    template || "",
  );
}

export const INDIA_STATES_AND_UTS = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];
