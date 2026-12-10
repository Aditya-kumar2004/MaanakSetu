import { getJson } from "@/lib/api";

export async function fetchPublicNotices({
  page = 1,
  limit = 10,
  search = "",
  category = "",
  year = "",
} = {}) {
  return getJson("/api/notices", {
    page,
    limit,
    search,
    category: category && category !== "All Notices" ? category : "",
    year: year && year !== "All Years" ? year : "",
  });
}
