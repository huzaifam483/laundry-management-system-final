// Reads ?page=&limit= safely. Limit is capped to protect the database.
function getPaging(query, defaultLimit = 5) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, offset: (page - 1) * limit };
}

module.exports = { getPaging };
