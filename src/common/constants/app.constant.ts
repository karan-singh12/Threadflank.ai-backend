export const APP_CONSTANTS = {
  // Pagination
  pagination: {
    defaultLimit:   50,
    maxLimit:       200,
    adminLimit:     100,
  },

  // Rate limiting, mirrors the ThrottlerModule config in app.module.ts
  rateLimit: {
    defaultLimit:   100,
    defaultTtlMs:   60_000,

    authLimit:      10,
    authTtlMs:      60_000,

    uploadLimit:    20,
    uploadTtlMs:    60_000,

    // WebSocket messages per user
    wsMessageLimit: 20,
    wsMessageTtlMs: 10_000,
  },

  // File Uploads
  uploads: {
    maxFileSizeBytes:   100 * 1024 * 1024,
    allowedImageTypes:  ['png', 'jpg', 'jpeg'] as const,
    publicDir:          'public',
  },

  // Friends
  friends: {
    suggestionsLimit: 10,
  },

  // JWT
  jwt: {
    defaultExpiry:   '10d',
    fallbackSecret:  'super-secret-key-12345', // override with JWT_SECRET
  },

  // Redis
  redis: {
    defaultHost: '127.0.0.1',
    defaultPort: 6379,
  },

  // Admin auth
  adminAuth: {
    accessTokenExpiry:  process.env.ADMIN_ACCESS_TOKEN_EXPIRES_IN || '15m',
    refreshTokenExpiry: process.env.ADMIN_REFRESH_TOKEN_EXPIRES_IN || '7d',
    refreshTokenExpiryMs: 7 * 24 * 60 * 60 * 1000, // used to compute AdminRefreshToken.expiresAt
    passwordResetExpiryMin: Number(process.env.ADMIN_PASSWORD_RESET_EXPIRES_MIN || 30),
    fallbackAccessSecret:  'admin-super-secret-key-change-me',
    fallbackRefreshSecret: 'admin-refresh-super-secret-key-change-me',
  },

  // Brand stories
  brandStories: {
    defaultTtlMs: 24 * 60 * 60 * 1000,
  },
} as const;
