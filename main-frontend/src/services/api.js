import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://sage-production-85bc.up.railway.app"
    : "http://127.0.0.1:5000");

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Lets the app sign the person out when the server stops accepting their token.
let signedOut = () => {};
export function onSignedOut(handler) {
  signedOut = handler;
  return () => {
    signedOut = () => {};
  };
}

api.interceptors.response.use(undefined, (error) => {
  const { status } = error.response || {};
  const signingIn = error.config?.url?.startsWith("/auth/login");
  // 422 is what the server sends for a token it can't read
  if ((status === 401 || status === 422) && !signingIn && localStorage.getItem("token")) {
    signedOut();
  }
  return Promise.reject(error);
});

// Auth endpoints
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  me: () => api.get("/auth/me"),
};

// Club endpoints
export const clubAPI = {
  getAll: () => api.get("/clubs/"),
  get: (uid) => api.get(`/clubs/${uid}`),
  join: (uid) => api.post(`/clubs/${uid}/join`),
  leave: (uid) => api.post(`/clubs/${uid}/leave`),
  getMembers: (uid) => api.get(`/clubs/${uid}/members`),
};

// Event endpoints
export const eventAPI = {
  getAll: () => api.get("/events/"),
  get: (uid) => api.get(`/events/${uid}`),
  join: (uid) => api.post(`/events/${uid}/join`),
  leave: (uid) => api.post(`/events/${uid}/leave`),
  getClubEvents: (clubUid) => api.get(`/events/club/${clubUid}`),
};

// Comment endpoints
export const commentAPI = {
  getEventComments: (eventUid) => api.get(`/comments/event/${eventUid}`),
  create: (data) => api.post("/comments/", data),
  reply: (commentUid, data) => api.post(`/comments/${commentUid}/reply`, data),
};

export default api;
