import { useEffect, useRef, useCallback, useState } from "react";

/**
 * Hook personnalisé pour gérer une connexion WebSocket
 * 
 * Gère :
 * - L'ouverture et la fermeture de la connexion
 * - L'envoi de messages
 * - L'état de connexion
 * 
 * @param {string} url - URL du serveur WebSocket (ex: "ws://192.168.1.1:8081")
 * @param {string} [token] - Token d'authentification optionnel (passé en query param)
 * 
 * @returns {Object} Objet contenant :
 *   - send: (data: any) => void - Envoie un message au serveur
 *   - connected: boolean - État de la connexion
 *   - wsRef: RefObject - Référence directe au WebSocket (usage avancé)
 * 
 * @example
 * const { send, connected } = useWebSocket("ws://192.168.1.1:8081", "mon-token");
 * if (connected) {
 *   send({ operation: "create_poi", poi: { name: "Point 1" } });
 * }
 */
export function useWebSocket(url: string, token?: string) {
  // Référence au WebSocket pour accès direct si nécessaire
  const wsRef = useRef<WebSocket | null>(null);
  
  // État booléen pour tracker si le WebSocket est connecté
  const [connected, setConnected] = useState(false);

  // Initialisation et gestion du cycle de vie de la connexion
  useEffect(() => {
    let ws: WebSocket;
    try {
      // Construire l'URL avec le token en paramètre de query si fourni
      const fullUrl = token ? `${url}?token=${token}` : url;
      
      // Créer la connexion WebSocket
      ws = new WebSocket(fullUrl);
      wsRef.current = ws;

      // Événement : connexion établie
      ws.onopen = () => {
        setConnected(true);
        console.log("WebSocket connected");
      };

      // Événement : connexion fermée
      ws.onclose = () => {
        setConnected(false);
        console.log("WebSocket closed");
      };

      // Événement : erreur de connexion
      ws.onerror = (err) => {
        console.warn("WebSocket error", err);
      };
    } catch (e) {
      console.error("useWebSocket init error", e);
    }

    // Nettoyage : fermer la connexion à la désinitialisation
    return () => {
      try {
        wsRef.current?.close();
      } catch (e) {
        /* ignore */
      }
      wsRef.current = null;
    };
  }, [url, token]); // Re-initialiser si l'URL ou le token change

  /**
   * Fonction pour envoyer un message au serveur
   * Convertit automatiquement les objets en JSON
   * Vérifie que la connexion est ouverte avant d'envoyer
   */
  const send = useCallback((data: any) => {
    try {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        // Envoyer le message (conversion en JSON si nécessaire)
        wsRef.current.send(typeof data === "string" ? data : JSON.stringify(data));
      } else {
        console.warn("WebSocket not open: cannot send");
      }
    } catch (e) {
      console.error("WebSocket send error", e);
    }
  }, []);

  // Retourner les API publiques du hook
  return { send, connected, wsRef } as const;
}
