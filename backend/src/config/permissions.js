const permissions = {
  SUPER_ADMIN: [
    "organizations:create", "organizations:read", "organizations:update", "organizations:delete",
    "users:create", "users:read", "users:update", "users:delete", "roles:assign",
    "analytics:read", "audit:read", "settings:update"
  ],
  ORGANIZATION_ADMIN: [
    "organizations:read", "organizations:update",
    "users:create", "users:read", "users:update", "users:delete", "roles:assign",
    "knowledgebases:create", "knowledgebases:read", "knowledgebases:update", "knowledgebases:delete",
    "documents:create", "documents:read", "documents:update", "documents:delete",
    "ai:chat", "ai:search", "analytics:read", "audit:read", "settings:update"
  ],
  KNOWLEDGE_MANAGER: [
    "knowledgebases:create", "knowledgebases:read", "knowledgebases:update",
    "documents:create", "documents:read", "documents:update", "documents:delete",
    "ai:chat", "ai:search"
  ],
  EMPLOYEE: [
    "knowledgebases:read", "documents:read",
    "ai:chat", "ai:search"
  ]
};

module.exports = permissions;
