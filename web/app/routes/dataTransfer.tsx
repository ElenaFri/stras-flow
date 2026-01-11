import { redirect, useLoaderData, useSearchParams } from "react-router";
import { SideMenu } from "~/components/map/SideMenu";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { API_BASE_URL } from "~/components/map/constants";
import { EventHeader } from "~/components/shared/EventHeader";
import { MiniMapClient } from "~/components/map/MiniMapClient";

export function meta() {
  return [
    { title: "Envoi de données - Stras' Flow" },
    {
      name: "description",
      content: "Transfert de données avec l'application mobile",
    },
  ];
}

export async function clientLoader() {
  if (
    typeof window !== "undefined" &&
    sessionStorage.getItem("authenticated") !== "true"
  ) {
    throw redirect("/");
  }

  const [eventsRes, poisRes] = await Promise.all([
    fetch(`${API_BASE_URL}/events`),
    fetch(`${API_BASE_URL}/points`),
  ]);

  const events = eventsRes.ok ? await eventsRes.json() : [];
  const pois = poisRes.ok ? await poisRes.json() : [];

  return { events, pois };
}

export default function DataTransferPage() {
  const { events, pois } = useLoaderData<typeof clientLoader>();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get("mode") || "send";

  const sendCanvasRef = useRef<HTMLCanvasElement>(null);
  const receiveCanvasRef = useRef<HTMLCanvasElement>(null);

  // Récupérer l'événement depuis l'URL ou sessionStorage
  const urlEventId = searchParams.get("eventId");
  const storedEventId = typeof window !== "undefined" 
    ? sessionStorage.getItem("selectedEventId") 
    : null;
  const selectedEventId = urlEventId 
    ? Number(urlEventId) 
    : (storedEventId ? Number(storedEventId) : null);
  
  // Sauvegarder l'eventId en sessionStorage si présent
  useEffect(() => {
    if (selectedEventId) {
      sessionStorage.setItem("selectedEventId", selectedEventId.toString());
    }
  }, [selectedEventId]);
  
  const selectedEvent = events.find((e: any) => e.id === selectedEventId);
  
  // Filtrer les POI de l'événement sélectionné
  const eventPois = selectedEventId
    ? pois.filter((poi: any) => poi.eventId === selectedEventId)
    : [];

  const [isMenuExpanded, setIsMenuExpanded] = useState(false);
  const [localIp, setLocalIp] = useState<string | null>(null);
  const [apiPort, setApiPort] = useState<string>("4000");
  const [lastUpdate, setLastUpdate] = useState(Date.now());

  // Détecter l'IP locale
  useEffect(() => {
    // Utiliser directement l'API pour récupérer l'IP
    fetch(`${API_BASE_URL}/mobile-sync/ip`)
      .then((r) => r.json())
      .then((d) => {
        setLocalIp(d.ip);
        setApiPort(String(d.port));
      })
      .catch(() => {
        // En cas d'erreur, essayer de détecter via WebRTC
        try {
          const pc = new RTCPeerConnection({ iceServers: [] });
          pc.createDataChannel("");
          pc.createOffer().then((offer) => pc.setLocalDescription(offer));

          pc.onicecandidate = (ice) => {
            if (!ice || !ice.candidate || !ice.candidate.candidate) return;
            
            const ipRegex = /([0-9]{1,3}\.){3}[0-9]{1,3}/;
            const match = ipRegex.exec(ice.candidate.candidate);
            
            if (match) {
              const detectedIp = match[0];
              if (!detectedIp.startsWith("127.") && !detectedIp.startsWith("172.")) {
                setLocalIp(detectedIp);
                pc.close();
              }
            }
          };
        } catch (e) {
          console.error("Impossible de détecter l'IP:", e);
        }
      });
  }, []);

  // Mémoriser les URLs des QR codes pour éviter de les recalculer
  const receiveUrl = useMemo(() => {
    if (!localIp) return null;
    return `http://${localIp}:${apiPort}/api/mobile-sync/sync`;
  }, [localIp, apiPort]);

  const sendUrl = useMemo(() => {
    if (!localIp || !selectedEventId) return null;
    return `http://${localIp}:${apiPort}/api/mobile-sync/event/${selectedEventId}`;
  }, [localIp, apiPort, selectedEventId]);

  // Générer le QR code de réception une seule fois
  const generateReceiveQR = useCallback(async () => {
    if (!receiveUrl || !receiveCanvasRef.current) return;
    const QRCode = (await import("qrcode")).default;
    QRCode.toCanvas(receiveCanvasRef.current, receiveUrl, {
      width: 250,
      margin: 2,
    });
  }, [receiveUrl]);

  // Générer le QR code d'envoi une seule fois
  const generateSendQR = useCallback(async () => {
    if (!sendUrl || !sendCanvasRef.current) return;
    const QRCode = (await import("qrcode")).default;
    QRCode.toCanvas(sendCanvasRef.current, sendUrl, {
      width: 250,
      margin: 2,
    });
  }, [sendUrl]);

  // Générer les QR codes uniquement quand les URLs changent ou quand on revient sur l'onglet
  useEffect(() => {
    if (mode === "receive") {
      generateReceiveQR();
    }
  }, [generateReceiveQR, mode]);

  useEffect(() => {
    if (mode === "send") {
      generateSendQR();
    }
  }, [generateSendQR, mode]);

  // Polling pour détecter les nouveaux POI du mobile
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/mobile-sync/check`);
        if (res.ok) {
          const data = await res.json();
          if (data.lastSync > lastUpdate) {
            setLastUpdate(data.lastSync);
            window.location.reload();
          }
        }
      } catch (e) {
        // Ignorer les erreurs de polling
      }
    }, 2000); // Vérifier toutes les 2 secondes

    return () => clearInterval(interval);
  }, [lastUpdate]);

  return (
    <>
      <EventHeader
        color="violet"
        isMenuExpanded={isMenuExpanded}
        offsetFromMenu={20}
        eventId={selectedEventId}
      />
      <SideMenu onExpandedChange={setIsMenuExpanded} />

      <div
        style={{
          minHeight: "100vh",
          backgroundColor: "rgba(88,168,76,0.85)",
          padding: "2rem",
          paddingLeft: isMenuExpanded ? "260px" : "20px",
          paddingTop: "100px",
          transition: "padding-left 0.3s ease",
        }}
      >
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              marginBottom: "2rem",
              color: "#000",
            }}
          >
            {mode === "send" ? "Partir en mission" : "Retour de mission"}
          </h1>

          {mode === "send" ? (
            // Mode: Envoyer un événement au mobile
            <div>
              {selectedEvent ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "2rem",
                    alignItems: "start",
                  }}
                >
                  {/* Colonne gauche : QR Code et informations */}
                  <div
                    style={{
                      backgroundColor: "white",
                      borderRadius: "8px",
                      padding: "2rem",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: "1.1rem",
                        fontWeight: "600",
                        marginBottom: "1rem",
                        color: "#8A33A6",
                      }}
                    >
                      {selectedEvent.title}
                    </h3>

                    {selectedEvent.description && (
                      <p
                        style={{
                          fontSize: "0.95rem",
                          color: "#666",
                          marginBottom: "1.5rem",
                          lineHeight: "1.5",
                        }}
                      >
                        {selectedEvent.description}
                      </p>
                    )}

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        marginBottom: "1rem",
                      }}
                    >
                      <canvas ref={sendCanvasRef} />
                    </div>

                    <div
                      style={{
                        fontSize: "0.9rem",
                        color: "#8A33A6",
                        textAlign: "center",
                        fontWeight: "500",
                      }}
                    >
                      Scannez ce QR code avec l'application mobile
                    </div>
                  </div>

                  {/* Colonne droite : Carte */}
                  <div
                    style={{
                      backgroundColor: "white",
                      borderRadius: "8px",
                      padding: "1rem",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                      height: "500px",
                    }}
                  >
                    <MiniMapClient
                      eventGeometries={selectedEvent.geometries || []}
                      eventName={selectedEvent.title}
                    />
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: "white",
                    borderRadius: "8px",
                    padding: "2rem",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                    textAlign: "center",
                  }}
                >
                  <p style={{ fontSize: "1.1rem", color: "#666" }}>
                    Aucun événement sélectionné. Veuillez sélectionner un
                    événement depuis la page d'accueil.
                  </p>
                </div>
              )}
            </div>
          ) : (
            // Mode: Retour de mission
            <div>
              {selectedEvent ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "2rem",
                    alignItems: "start",
                  }}
                >
                  {/* Colonne gauche : QR Code et informations */}
                  <div
                    style={{
                      backgroundColor: "white",
                      borderRadius: "8px",
                      padding: "2rem",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                    }}
                  >
                    <h3
                      style={{
                        fontSize: "1.1rem",
                        fontWeight: "600",
                        marginBottom: "1rem",
                        color: "#8A33A6",
                      }}
                    >
                      {selectedEvent.title}
                    </h3>

                    {selectedEvent.description && (
                      <p
                        style={{
                          fontSize: "0.95rem",
                          color: "#666",
                          marginBottom: "1.5rem",
                          lineHeight: "1.5",
                        }}
                      >
                        {selectedEvent.description}
                      </p>
                    )}

                    <div
                      style={{
                        backgroundColor: "#F5F5F5",
                        borderRadius: "8px",
                        padding: "1rem",
                        marginBottom: "1.5rem",
                      }}
                    >
                      <p
                        style={{
                          fontSize: "0.9rem",
                          color: "#666",
                          marginBottom: "0.5rem",
                        }}
                      >
                        Points d'intérêt enregistrés : <strong>{eventPois.length}</strong>
                      </p>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "1rem",
                      }}
                    >
                      <p
                        style={{
                          fontSize: "0.95rem",
                          color: "#666",
                          textAlign: "center",
                        }}
                      >
                        Scannez ce QR code depuis le mobile pour envoyer les
                        points collectés
                      </p>

                      <canvas ref={receiveCanvasRef} />
                    </div>
                  </div>

                  {/* Colonne droite : Carte */}
                  <div
                    style={{
                      backgroundColor: "white",
                      borderRadius: "8px",
                      padding: "1rem",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                      height: "500px",
                    }}
                  >
                    <MiniMapClient
                      eventGeometries={selectedEvent.geometries || []}
                      eventName={selectedEvent.title}
                      pois={eventPois}
                    />
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: "white",
                    borderRadius: "8px",
                    padding: "2rem",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                    textAlign: "center",
                  }}
                >
                  <p style={{ fontSize: "1.1rem", color: "#666" }}>
                    Aucun événement sélectionné. Veuillez sélectionner un
                    événement depuis la page d'accueil.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
