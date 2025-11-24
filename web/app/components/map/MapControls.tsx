import { ExportButton } from "../export/ExportButton";
import { ExportPDFEquipmentButton } from "../export/ExportPDFEquipmentButton";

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
