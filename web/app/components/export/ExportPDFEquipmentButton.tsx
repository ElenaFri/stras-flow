import { useSearchParams } from 'react-router';

interface Props {
    mapInstance?: any;
}

export function ExportPDFEquipmentButton({ mapInstance }: Props) {
    const [searchParams, setSearchParams] = useSearchParams();
    const isGenerating = searchParams.get("pdfGenerating") === "true";

    const openModal = () => {
        const params = new URLSearchParams(searchParams);
        params.set("exportModal", "pdf");
        setSearchParams(params);
    };

    return (
        <button
            onClick={openModal}
            disabled={isGenerating}
            style={{
                position: "absolute",
                bottom: "80px",
                right: "220px",
                zIndex: 2000,
                padding: "12px 20px",
                background: "#C997EA",
                color: "#2E2E2E",
                border: "none",
                borderRadius: "8px",
                boxShadow: "0 4px 8px rgba(0,0,0,0.3)",
                cursor: isGenerating ? "wait" : "pointer",
                fontSize: "14px",
                fontWeight: "bold",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.2s ease",
                opacity: isGenerating ? 0.7 : 1
            }}
            onMouseEnter={(e) => {
                if (!isGenerating) {
                    e.currentTarget.style.background = "#B87BD9";
                    e.currentTarget.style.transform = "scale(1.05)";
                }
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.background = "#C997EA";
                e.currentTarget.style.transform = "scale(1)";
            }}
        >
            <span style={{ fontSize: "18px" }}>📄</span>
            {isGenerating ? 'Chargement...' : 'Imprimer'}
        </button>
    );
}
