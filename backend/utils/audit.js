/**
 * Record an immutable audit trail entry inside an active database transaction (`client`).
 */
async function writeAudit(
  client,
  {
    actorUserId = null,
    actorRole = "SYSTEM",
    action,
    entityType,
    entityId = null,
    metadata = {},
    ipAddress = null,
  },
) {
  const result = await client.query(
    `INSERT INTO audit_logs (
       actor_user_id, actor_role, action, entity_type, entity_id, metadata, ip_address
     )
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
     RETURNING id, created_at`,
    [
      actorUserId,
      String(actorRole || "SYSTEM").toUpperCase(),
      action,
      entityType,
      entityId == null ? null : String(entityId),
      JSON.stringify(metadata || {}),
      ipAddress ? String(ipAddress).slice(0, 64) : null,
    ],
  );
  return result.rows[0];
}

function extractRequestIp(req) {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || "").slice(0, 64) || null;
}

module.exports = {
  writeAudit,
  extractRequestIp,
};
