const configuredApi = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const clientApiUrl = process.env.NODE_ENV === 'development' && /^https?:\/\//.test(configuredApi)
  ? '/api/v1'
  : configuredApi;
