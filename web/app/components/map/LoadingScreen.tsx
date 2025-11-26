interface LoadingScreenProps {
    loadingProgress: number;
}

export function LoadingScreen({ loadingProgress }: LoadingScreenProps) {
    return (
        <div style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "#58A84C",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
        }}>
            <div style={{
                fontSize: "18px",
                fontWeight: "bold",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "20px"
            }}>
            {/* Logo et nom de l'application */}
            <div style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "15px"
            }}>
                <img 
                    src="/icon.png" 
                    alt="Stras' Flow Logo" 
                    style={{
                        width: "100px",
                        height: "100px",
                        objectFit: "contain"
                    }}
                />
                <h1 style={{
                    margin: "0",
                    fontSize: "32px",
                    fontWeight: "bold",
                    color: "#2E2E2E",
                    letterSpacing: "1px"
                }}>
                    Stras' Flow
                </h1>
            </div>
            
            <div>Chargement de la carte...</div>
            {loadingProgress > 0 && (
                <div style={{ marginTop: "10px" }}>
                    <div style={{
                        width: "200px",
                        height: "6px",
                        backgroundColor: "#f0f0f0",
                        borderRadius: "3px",
                        overflow: "hidden"
                    }}>
                        <div style={{
                            width: `${loadingProgress}%`,
                            height: "100%",
                            backgroundColor: "#8A33A6",
                            transition: "width 0.3s ease"
                        }}></div>
                    </div>
                    <div style={{ marginTop: "5px", fontSize: "14px" }}>
                        {loadingProgress}% - Données OSM
                    </div>
                </div>
            )}
            </div>
        </div>
    );
}
