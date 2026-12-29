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
  create: (data) => api.post("/clubs/", data),
  get: (uid) => api.get(`/clubs/${uid}`),
  update: (uid, data) => api.put(`/clubs/${uid}`, data),
  join: (uid) => api.post(`/clubs/${uid}/join`),
  getMembers: (uid) => api.get(`/clubs/${uid}/members`),
  getMyClubs: () => api.get("/clubs/my-clubs"),
  getStats: (uid) => api.get(`/clubs/${uid}/stats`),
  addExec: (uid, data) => api.post(`/clubs/${uid}/execs`, data),
  removeExec: (uid, userUid) => api.delete(`/clubs/${uid}/execs/${userUid}`),
};

// Event endpoints
export const eventAPI = {
  create: (data) => api.post("/events/", data),
  get: (uid) => api.get(`/events/${uid}`),
  update: (uid, data) => api.put(`/events/${uid}`, data),
  join: (uid) => api.post(`/events/${uid}/join`),
  getClubEvents: (clubUid) => api.get(`/events/club/${clubUid}`),
  delete: (uid) => api.delete(`/events/${uid}`),
};

// Timetable data: how many students are in class at each hour
export const calendarAPI = {
  heatmap: () => api.get("/calendar/heatmap"),
};

// Media endpoints
export const mediaAPI = {
  upload: (file, presetType) => {
    const fd = new FormData();
    fd.append("file", file);
    if (presetType) fd.append("preset_type", presetType);
    return api.post("/media/upload", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export default api;
