import { redirect } from "react-router";
import type { Route } from "./+types/data-transfer";
import { SideMenu } from "~/components/map/SideMenu";
import { useEffect, useRef } from "react";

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
    return {};
}

export default function DataTransferPage() {
    const receiveCanvasRef = useRef<HTMLCanvasElement>(null);
    const sendCanvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const loadQRCode = async () => {
            const QRCode = (await import('qrcode')).default;
            
            // QR pour recevoir les POIs depuis le mobile
            if (receiveCanvasRef.current) {
                const receiveUrl = `${window.location.origin}/api/mobile/sync/receive`;
                QRCode.toCanvas(receiveCanvasRef.current, receiveUrl, {
                    width: 250,
                    margin: 2,
                    color: {
                        dark: '#000000',
                        light: '#FFFFFF'
                    }
                });
            }

            // QR pour envoyer un projet vers le mobile
            if (sendCanvasRef.current) {
                const sendUrl = `${window.location.origin}/api/mobile/sync/send`;
                QRCode.toCanvas(sendCanvasRef.current, sendUrl, {
                    width: 250,
                    margin: 2,
                    color: {
                        dark: '#000000',
                        light: '#FFFFFF'
                    }
                });
            }
        };

        loadQRCode();
    }, []);

    return (
        <>
            <SideMenu />
            <div style={{
                minHeight: "100vh",
                backgroundColor: "rgba(88, 168, 76, 0.85)",
                padding: "2rem",
                paddingLeft: "80px"
            }}>
                <div style={{
                    maxWidth: "1200px",
                    margin: "0 auto"
                }}>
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
                        {/* QR Code - Recevoir des POIs */}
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
                                Scannez ce QR code avec l'application mobile pour envoyer les points d'intérêt collectés sur le terrain
                            </p>
                            <div style={{
                                display: "flex",
                                justifyContent: "center",
                                marginBottom: "1rem"
                            }}>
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

                        {/* QR Code - Envoyer un projet */}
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
                                Scannez ce QR code avec l'application mobile pour recevoir le nom et la géométrie du projet sélectionné
                            </p>
                            <div style={{
                                display: "flex",
                                justifyContent: "center",
                                marginBottom: "1rem"
                            }}>
                                <canvas ref={sendCanvasRef} />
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
