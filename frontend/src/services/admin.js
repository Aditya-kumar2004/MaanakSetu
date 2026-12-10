import { deleteJson, downloadFile, getJson, patchJson, postJson } from "@/lib/api";
import { fetchContactMessages } from "@/services/contact";
import { fetchGrievances } from "@/services/grievance";

export async function fetchAdminOverview() {
  return getJson("/api/admin/overview");
}

export async function fetchAdminUsers({
  page = 1,
  limit = 20,
  search = "",
  role = "",
  status = "",
  district = "",
} = {}) {
  return getJson("/api/admin/users", {
    page,
    limit,
    search,
    role: role && role !== "ALL" ? role : "",
    status: status && status !== "ALL" ? status : "",
    district: district && district !== "ALL" ? district : "",
  });
}

export async function fetchAdminUserDetail(id) {
  return getJson(`/api/admin/users/${id}`);
}

export async function createAdminUser(payload) {
  return postJson("/api/admin/users", payload);
}

export async function updateAdminUserStatus(id, payload) {
  return patchJson(`/api/admin/users/${id}/status`, payload);
}

export async function resetAdminUserPassword(id) {
  return postJson(`/api/admin/users/${id}/reset-password`, {});
}

export async function fetchAdminBusinesses({
  page = 1,
  limit = 20,
  search = "",
  state = "",
  district = "",
  status = "",
} = {}) {
  return getJson("/api/admin/businesses", {
    page,
    limit,
    search,
    state: state && state !== "ALL" ? state : "",
    district: district && district !== "ALL" ? district : "",
    status: status && status !== "ALL" ? status : "",
  });
}

export async function createAdminBusiness(payload) {
  return postJson("/api/admin/businesses", payload);
}

export async function fetchAdminBusinessDetail(id) {
  return getJson(`/api/admin/businesses/${id}`);
}

export async function fetchAdminTestCentres({
  page = 1,
  limit = 20,
  search = "",
  status = "",
} = {}) {
  return getJson("/api/admin/test-centres", {
    page,
    limit,
    search,
    status: status && status !== "ALL" ? status : "",
  });
}

export async function createAdminTestCentre(payload) {
  return postJson("/api/admin/test-centres", payload);
}

export async function updateAdminTestCentre(id, payload) {
  return patchJson(`/api/admin/test-centres/${id}`, payload);
}

export async function fetchAdminGrievances(params) {
  return fetchGrievances(params);
}

export async function fetchAdminGrievanceDetail(id) {
  return getJson(`/api/admin/grievances/${id}`);
}

export async function updateAdminGrievanceStatus(id, payload) {
  return patchJson(`/api/admin/grievances/${id}/status`, payload);
}

export async function fetchAdminContacts(params) {
  return fetchContactMessages(params);
}

export async function fetchAdminContactDetail(id) {
  return getJson(`/api/admin/contact-messages/${id}`);
}

export async function replyAdminContactMessage(id, payload) {
  return postJson(`/api/admin/contact-messages/${id}/reply`, payload);
}

export async function fetchAdminReportsSummary() {
  return getJson("/api/admin/reports/summary");
}

export async function exportAdminReportCsv(type) {
  const dateStamp = new Date().toISOString().slice(0, 10);
  return downloadFile(`/api/admin/reports/export/${type}`, `maanaksetu-${type}-${dateStamp}.csv`);
}

export async function fetchAdminAuditLogs({
  page = 1,
  limit = 20,
  search = "",
  actor = "",
  action = "",
  entityType = "",
  dateFrom = "",
  dateTo = "",
} = {}) {
  return getJson("/api/admin/audit-logs", {
    page,
    limit,
    search,
    actor,
    action: action && action !== "ALL" ? action : "",
    entityType: entityType && entityType !== "ALL" ? entityType : "",
    dateFrom,
    dateTo,
  });
}

export async function fetchAdminNotices({
  page = 1,
  limit = 20,
  search = "",
  category = "",
  published = "",
} = {}) {
  return getJson("/api/admin/notices", {
    page,
    limit,
    search,
    category: category && category !== "ALL" ? category : "",
    published: published && published !== "ALL" ? published : "",
  });
}

export async function createAdminNotice(payload) {
  return postJson("/api/admin/notices", payload);
}

export async function updateAdminNotice(id, payload) {
  return patchJson(`/api/admin/notices/${id}`, payload);
}

export async function deleteAdminNotice(id) {
  return deleteJson(`/api/admin/notices/${id}`);
}
