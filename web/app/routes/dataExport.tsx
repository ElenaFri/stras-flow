import { redirect } from "react-router";
import { SideMenu } from "~/components/map/SideMenu";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";
import { EventHeader } from "~/components/shared/EventHeader";

export function loader({ request }: { request: Request }) {
  const url = new URL(request.url);
  // Récupère l'ID depuis ?eventId pour rester cohérent avec le SideMenu
  const exportId = url.searchParams.get("eventId");
  if (!exportId) {
    return redirect("/projectSelection");
  }

  return { exportId };
}
export async function clientLoader() {
  if (
    typeof window !== "undefined" &&
    sessionStorage.getItem("authenticated") !== "true"
  ) {
    throw redirect("/");
  }

  const res = await fetch(`${API_BASE_URL}/events`);
  const events = res.ok ? await res.json() : [];

  return { events };
}

export default function DataExportRoute({ loaderData }: {
  loaderData: { exportId: string } | { events: any };
}) {
  const exportId = 'exportId' in loaderData ? loaderData.exportId : null;
  const selectedEventId = exportId ? Number(exportId) : null;
  const sendCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isMenuExpanded, setIsMenuExpanded] = useState(false);
  const [localIp, setLocalIp] = useState<string | null>(null);
  const [apiPort, setApiPort] = useState<string>("4000");

  // Récupérer l'IP locale depuis l'API
  useEffect(() => {
    const fetchLocalIp = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/mobile-sync/ip`);
        if (res.ok) {
          const data = await res.json();
          setLocalIp(data.ip);
          setApiPort(data.port?.toString() || "4000");
        } else {
          // Fallback sur window.location.hostname
          setLocalIp(window.location.hostname);
        }
      } catch (err) {
        console.error("Erreur récupération IP:", err);
        setLocalIp(window.location.hostname);
      }
    };
    
    if (typeof window !== "undefined") {
      fetchLocalIp();
    }
  }, []);

  // Générer uniquement le QR code centré
  useEffect(() => {
    const loadQR = async () => {
      if (!localIp || !selectedEventId || !sendCanvasRef.current) return;

      const QR = await import("qrcode");
      const sendUrl = `http://${localIp}:${apiPort}/api/mobile-sync/event/${selectedEventId}`;

      // Utiliser la fonction nommée toCanvas du module
      QR.toCanvas(sendCanvasRef.current, sendUrl, {
        width: 320,
        margin: 2,
        errorCorrectionLevel: "M",
      });
    };
    loadQR();
  }, [selectedEventId, localIp, apiPort]);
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
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              marginBottom: "2rem",
              color: "#000",
            }}
          >
            Envoi de données
          </h1>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
              gap: "2rem",
            }}
          >
            <div
              style={{
                backgroundColor: "white",
                borderRadius: "8px",
                padding: "2rem",
                boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                textAlign: "center",
              }}
            >
              <h2
                style={{
                  fontSize: "1.3rem",
                  fontWeight: "600",
                  marginBottom: "1rem",
                  color: "#8A33A6",
                }}
              >
                Envoyer un événement au mobile
              </h2>

              {/* QR code uniquement, centré */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: "1rem",
                }}
              >
                <canvas
                  ref={sendCanvasRef}
                  style={{
                    backgroundColor: "#fff",
                    padding: "1rem",
                    borderRadius: "8px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                  }}
                />
              </div>

              <div
                style={{
                  fontSize: "0.85rem",
                  color: "#999",
                  fontStyle: "italic",
                  marginTop: "0.75rem",
                }}
              >
                Le mobile téléchargera cet événement
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}