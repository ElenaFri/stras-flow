// En développement : proxy Vite vers 127.0.0.1:4000
// En production Docker : utiliser l'hôte et le port API exposé
const API_ORIGIN =
  typeof window !== "undefined"
    ? `http://${window.location.hostname}:4000`
    : "http://127.0.0.1:4000";

export const API_BASE_URL = `${API_ORIGIN}/api`;
export const PHOTOS_BASE_URL = `${API_ORIGIN}/photos`;
