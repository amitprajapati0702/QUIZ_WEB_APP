import axios from "axios";

export const createApi = (getToken, onAccessToken) => {
  const api = axios.create({
    baseURL: "http://localhost:5000/api",
    withCredentials: true,
  });

  api.interceptors.request.use(config => {
    const token = typeof getToken === "function" ? getToken() : null;
    if (token) config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
    return config;
  });

  // response interceptor to handle expired access token
  api.interceptors.response.use(
    r => r,
    async (error) => {
      const original = error.config;
      // If a request failed with 401, don't try to refresh for auth endpoints
      // (login/register/forgot/reset). That causes extra roundtrips and delays
      // for user-initiated auth calls — we want those errors returned immediately.
      const authEndpointsToSkip = ['/auth/login', '/auth/register', '/auth/forgot', '/auth/reset', '/auth/refresh'];
      const url = original && (original.url || '');
      const isAuthEndpoint = authEndpointsToSkip.some(ep => url.includes(ep));
      if (error.response && error.response.status === 401 && !original._retry) {
        if (isAuthEndpoint) {
          // don't attempt silent refresh for auth endpoints; return error immediately
          return Promise.reject(error);
        }
        original._retry = true;
        try {
          const res = await api.post('/auth/refresh');
          const newAccess = res.data?.accessToken;
          if (newAccess && typeof onAccessToken === 'function') onAccessToken(newAccess);
          // set header and retry original
          original.headers = { ...original.headers, Authorization: `Bearer ${newAccess}` };
          return api(original);
        } catch (e) {
          // refresh failed
          return Promise.reject(error);
        }
      }
      return Promise.reject(error);
    }
  );

  return api;
};
