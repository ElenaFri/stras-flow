import { redirect, useLoaderData } from "react-router";
import { SideMenu } from "~/components/map/SideMenu";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";
import type { Route } from "./types/dataExport"
import { EventHeader } from "~/components/shared/EventHeader";

export function loader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url);
    // Récupère l'ID depuis ?eventId pour rester cohérent avec le SideMenu
    const exportId = url.searchParams.get("eventId");
    if (!exportId) {
        return redirect("/projectSelection");
    }

    return { exportId };
}
export async function clientLoader() {
    if (typeof window !== "undefined" && sessionStorage.getItem("authenticated") !== "true") {
        throw redirect("/");
    }

    const res = await fetch(`${API_BASE_URL}/projects`);
    const projects = res.ok ? await res.json() : [];

    return { projects };
}

export default function DataExportRoute({ loaderData }: Route.ComponentProps) {
    const [selectedProjectId] = useState<number | null>(Number(loaderData.exportId));
    const sendCanvasRef = useRef<HTMLCanvasElement>(null);
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const [localIp, setLocalIp] = useState<string | null>(null);
    const [apiPort] = useState<string>("4000");

    // Déterminer l'hôte local à partir de l'URL courante
    useEffect(() => {
        if (typeof window !== "undefined") {
            setLocalIp(window.location.hostname);
        }
    }, []);

    // Générer uniquement le QR code centré
    useEffect(() => {
        const loadQR = async () => {
            if (!localIp || !selectedProjectId || !sendCanvasRef.current) return;

            const QR = await import("qrcode");
            const sendUrl = `http://${localIp}:${apiPort}/api/mobile-sync/project/${selectedProjectId}`;

            // Utiliser la fonction nommée toCanvas du module
            QR.toCanvas(sendCanvasRef.current, sendUrl, {
                width: 320,
                margin: 2,
                errorCorrectionLevel: "M",
            });
        };
        loadQR();
    }, [selectedProjectId, localIp, apiPort]);
    return (
        <>
            <EventHeader color="violet" isMenuExpanded={isMenuExpanded} offsetFromMenu={20} />
            <SideMenu onExpandedChange={setIsMenuExpanded} />

            <div
                style={{
                    minHeight: "100vh",
                    backgroundColor: "rgba(88,168,76,0.85)",
                    padding: "2rem",
                    paddingLeft: isMenuExpanded ? "260px" : "20px",
                    paddingTop: "100px",
                    transition: "padding-left 0.3s ease"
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
                                Envoyer un projet au mobile
                            </h2>

                            {/* QR code uniquement, centré */}
                            <div style={{ display: "flex", justifyContent: "center", marginTop: "1rem" }}>
                                <canvas ref={sendCanvasRef} style={{
                                    backgroundColor: "#fff",
                                    padding: "1rem",
                                    borderRadius: "8px",
                                    boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                                }} />
                            </div>

                            <div style={{ fontSize: "0.85rem", color: "#999", fontStyle: "italic", marginTop: "0.75rem" }}>
                                Le mobile téléchargera ce projet
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>

    );
}