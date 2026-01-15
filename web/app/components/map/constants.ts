// En développement : proxy Vite vers 127.0.0.1:4000
// En production Docker : utiliser l'hôte et le port API exposé
export const API_BASE_URL =
  typeof window !== "undefined"
    ? `http://${window.location.hostname}:4000/api`
    : "http://127.0.0.1:4000/api";
