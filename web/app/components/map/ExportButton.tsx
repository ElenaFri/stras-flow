import { API_BASE_URL } from "./constants";

interface ExportButtonProps {
    className?: string;
}

export function ExportButton({ className }: ExportButtonProps) {
    const exportToExcel = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/equipments`);
            if (!response.ok) throw new Error('Erreur lors de la récupération des données');

            const data = await response.json();

            const headers = ['ID', 'Type', 'Quantité', 'Latitude', 'Longitude', 'Point d\'intérêt', 'Date de création'];
            const rows = data.map((eq: any) => [
                eq.id,
                eq.type?.name || 'N/A',
                eq.quantity,
                eq.lat.toFixed(6),
                eq.lon.toFixed(6),
                eq.pointOfInterest?.name || 'N/A',
                new Date(eq.createdAt).toLocaleDateString('fr-FR')
            ]);

            const csvContent = [
                headers.join(';'),
                ...rows.map((row: string[]) => row.join(';'))
            ].join('\n');

            const BOM = '\uFEFF';
            const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `equipements_${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Erreur lors de l\'export:', error);
            alert('Erreur lors de l\'export des données');
        }
    };

    return (
        <button
            onClick={exportToExcel}
            className={className}
            style={{
                position: "absolute",
                bottom: "80px",
                right: "20px",
                zIndex: 2000,
                padding: "12px 20px",
                background: "#C997EA",
                color: "#2d3748",
                border: "none",
                borderRadius: "8px",
                boxShadow: "0 4px 8px rgba(0,0,0,0.3)",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "bold",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.2s ease"
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.background = "#B87BD9";
                e.currentTarget.style.transform = "scale(1.05)";
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.background = "#C997EA";
                e.currentTarget.style.transform = "scale(1)";
            }}
        >
            <span style={{ fontSize: "18px" }}>📊</span>
            Exporter en Excel
        </button>
    );
}
