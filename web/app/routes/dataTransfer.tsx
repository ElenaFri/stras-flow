import { redirect, useLoaderData } from "react-router";
import { SideMenu } from "~/components/map/SideMenu";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";

export function meta() {
    return [
        { title: "Envoi de données - Stras' Flow" },
        { name: "description", content: "Transfert de données avec l'application mobile" },
    ];
}

export async function clientLoader() {
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }

    const res = await fetch(`${API_BASE_URL}/projects`);
    const projects = res.ok ? await res.json() : [];

    return { projects };
}

export default function DataTransferPage() {
    const { projects } = useLoaderData<typeof clientLoader>();

    const receiveCanvasRef = useRef<HTMLCanvasElement>(null);
    const sendCanvasRef = useRef<HTMLCanvasElement>(null);

    const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

    useEffect(() => {
        const loadQRCode = async () => {
            const QRCode = (await import("qrcode")).default;

            if (receiveCanvasRef.current) {
                const receiveUrl = `${window.location.origin}/api/mobile-sync/sync`;
                QRCode.toCanvas(receiveCanvasRef.current, receiveUrl, {
                    width: 250,
                    margin: 2,
                });
            }
        };

        loadQRCode();
    }, []);

    useEffect(() => {
        const gen = async () => {
            if (!selectedProjectId || !sendCanvasRef.current) return;

            const QRCode = (await import("qrcode")).default;

            const url = `${window.location.origin}/api/mobile-sync/project/${selectedProjectId}`;

            QRCode.toCanvas(sendCanvasRef.current, url, {
                width: 250,
                margin: 2,
            });
        };

        gen();
    }, [selectedProjectId]);

    return (
        <>
            <SideMenu />

            <div style={{
                minHeight: "100vh",
                backgroundColor: "rgba(88,168,76,0.85)",
                padding: "2rem",
                paddingLeft: "80px"
            }}>
                <div style={{ maxWidth: "1200px", margin: "0 auto" }}>

                    <h1 style={{
                        fontSize: "2rem",
                        fontWeight: "bold",
                        marginBottom: "2rem",
                        color: "#000"
                    }}>
                        Envoi de données
                    </h1>

                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
                        gap: "2rem"
                    }}>

     
                        <div style={{
                            backgroundColor: "white",
                            borderRadius: "8px",
                            padding: "2rem",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                            textAlign: "center"
                        }}>
                            <h2 style={{
                                fontSize: "1.3rem",
                                fontWeight: "600",
                                marginBottom: "1rem",
                                color: "#8A33A6"
                            }}>
                                Recevoir des points d'intérêt
                            </h2>

                            <p style={{
                                fontSize: "0.95rem",
                                color: "#666",
                                marginBottom: "1.5rem"
                            }}>
                                Scannez ce QR code avec l'application mobile pour envoyer les points collectés
                            </p>

                  
                            <div style={{ display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
                                <canvas ref={receiveCanvasRef} />
                            </div>

                            <div style={{
                                fontSize: "0.85rem",
                                color: "#999",
                                fontStyle: "italic"
                            }}>
                                Les POIs seront importés dans le projet sélectionné
                            </div>
                        </div>

               
                        <div style={{
                            backgroundColor: "white",
                            borderRadius: "8px",
                            padding: "2rem",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                            textAlign: "center"
                        }}>
                            <h2 style={{
                                fontSize: "1.3rem",
                                fontWeight: "600",
                                marginBottom: "1rem",
                                color: "#8A33A6"
                            }}>
                                Envoyer un projet
                            </h2>

                            <p style={{
                                fontSize: "0.95rem",
                                color: "#666",
                                marginBottom: "1.5rem"
                            }}>
                                Sélectionnez un projet puis scannez le QR code avec le mobile
                            </p>

                
                            <select
                                onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                                defaultValue=""
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    borderRadius: "6px",
                                    border: "1px solid #ccc",
                                    marginBottom: "1.5rem",
                                    fontSize: "1rem"
                                }}
                            >
                                <option value="" disabled>Choisir un projet…</option>
                                {projects.map((p: any) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>

                           
                            <div style={{ display: "flex", justifyContent: "center", minHeight: "260px" }}>
                                {selectedProjectId ? (
                                    <canvas ref={sendCanvasRef} />
                                ) : (
                                    <div style={{ color: "#aaa", marginTop: "60px" }}>
                                        Sélectionnez un projet pour générer le QR
                                    </div>
                                )}
                            </div>

                            <div style={{
                                fontSize: "0.85rem",
                                color: "#999",
                                fontStyle: "italic"
                            }}>
                                Le projet sera téléchargé sur le mobile
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </>
    );
}
