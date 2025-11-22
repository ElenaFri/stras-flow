import { ExportButton } from "./ExportButton";
import { ExportPDFEquipmentButton } from "./ExportPDFEquipmentButton";

interface MapControlsProps {
    mapInstance?: any;
}

export function MapControls({ mapInstance }: MapControlsProps) {
    return (
        <>
            <ExportPDFEquipmentButton mapInstance={mapInstance} />
            <ExportButton />
        </>
    );
}
