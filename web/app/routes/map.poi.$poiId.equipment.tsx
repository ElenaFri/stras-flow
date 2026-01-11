import {
  Form,
  useNavigate,
  useSearchParams,
  useParams,
  redirect,
  useOutletContext,
} from "react-router";
import type { Route } from "./+types/map.poi.$poiId.equipment";
import { useState, useEffect } from "react";
import { API_BASE_URL } from "../components/map/constants";
import { toast } from "~/utils/toast";
import { DraggableModal } from "../components/common/DraggableModal";

export async function loader({ params: _params }: Route.LoaderArgs) {
  // Récupérer les données du parent (loader de /map)
  // On n'a pas besoin de refetch, les données sont déjà chargées par le parent
  return null;
}

export async function action({ request, params }: Route.ActionArgs) {
  const url = new URL(request.url);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const poiId = params.poiId;

  if (intent === "delete-poi") {
    if (!poiId || isNaN(Number(poiId))) {
      throw new Error("ID de POI invalide");
    }

    const response = await fetch(`${API_BASE_URL}/points/${poiId}`, {
      method: "DELETE",
    });

    if (!response.ok && response.status !== 404) {
      throw new Error("Erreur lors de la suppression du POI");
    }

    const searchParams = new URLSearchParams(url.searchParams);
    return redirect(`/map?${searchParams}`);
  }

  // Aucune action reconnue, rediriger vers la carte
  const searchParams = new URLSearchParams(url.searchParams);
  return redirect(`/map?${searchParams}`);
}

export default function EquipmentModal() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { poiId } = useParams();

  // Récupérer les données du contexte parent via Outlet
  const { equipmentTypes: rawTypes, pois } = useOutletContext<{
    equipmentTypes: any[];
    pois: any[];
  }>();

  const equipmentTypes: any[] = rawTypes.map((t: any) => ({
    value: t.name
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/['éèê]/g, "e"),
    label: t.name,
    backendId: t.id,
    backendName: t.name,
  }));

  const currentPOI = poiId
    ? pois.find((p: any) => p.id === parseInt(poiId))
    : null;
  const poiName = currentPOI?.name || "";

  // État local pour les champs du formulaire
  const [type, setType] = useState("");
  const [elements, setElements] = useState(1);
  const [elementLength, setElementLength] = useState<number | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [useAutoCalculation, setUseAutoCalculation] = useState(false);

  // Récupérer les tailles disponibles pour le type sélectionné
  const selectedTypeData = rawTypes.find(
    (t: any) =>
      t.name
        .toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/['éèê]/g, "e") === type,
  );
  const availableSizes = selectedTypeData?.sizes || [];

  // Présélectionner automatiquement s'il n'y a qu'une seule taille
  useEffect(() => {
    if (availableSizes.length === 1) {
      const sizeValue = parseFloat(availableSizes[0].replace(/[^0-9.]/g, ""));
      setElementLength(sizeValue);
    }
  }, [availableSizes]);

  const handleCancel = () => {
    navigate("/map?" + searchParams.toString());
  };

  const handleDelete = async (e: React.FormEvent) => {
    if (
      !(await toast.confirm(
        `Supprimer le point à sécuriser "${poiName}" et tous ses équipements ?`,
      ))
    ) {
      e.preventDefault();
    }
  };

  if (!poiId || !currentPOI) {
    return null;
  }

  return (
    <DraggableModal
      isOpen={true}
      onClose={handleCancel}
      title="Ajouter un équipement"
      width="550px"
    >
      <div
        style={{
          fontSize: "13px",
          marginBottom: "16px",
          color: "#2E2E2E",
        }}
      >
        Point à sécuriser : <strong>{poiName}</strong>
      </div>

      <div style={{ marginBottom: "16px" }}>
        <label
          style={{
            display: "block",
            marginBottom: "8px",
            fontWeight: "bold",
            color: "#2E2E2E",
          }}
        >
          Type d'équipement * :
        </label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          required
          style={{
            width: "100%",
            padding: "10px",
            border: "1px solid #ddd",
            borderRadius: "4px",
            fontSize: "14px",
            color: "#2E2E2E",
            backgroundColor: "white",
            cursor: "pointer",
            boxSizing: "border-box",
          }}
        >
          <option value="">-- Sélectionner un type --</option>
          {equipmentTypes.map((t: any) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom: "16px" }}>
        <label
          style={{
            display: "block",
            marginBottom: "8px",
            fontWeight: "bold",
            color: "#2E2E2E",
          }}
        >
          Nombre d'éléments * :
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <input
            type="number"
            min="1"
            max="10000"
            value={elements}
            onChange={(e) => setElements(parseInt(e.target.value) || 1)}
            disabled={useAutoCalculation}
            required
            style={{
              flex: 1,
              padding: "10px",
              border: "1px solid #ddd",
              borderRadius: "4px",
              fontSize: "14px",
              color: useAutoCalculation ? "#999" : "#2E2E2E",
              backgroundColor: useAutoCalculation ? "#f5f5f5" : "white",
              boxSizing: "border-box",
            }}
          />
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              color: "#666",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <input
              type="checkbox"
              checked={useAutoCalculation}
              onChange={(e) => setUseAutoCalculation(e.target.checked)}
              style={{
                width: "16px",
                height: "16px",
                cursor: "pointer",
                accentColor: "#8A33A6",
              }}
            />
            Calcul auto
          </label>
        </div>
        {useAutoCalculation && (
          <div
            style={{
              marginTop: "6px",
              fontSize: "12px",
              color: "#666",
              fontStyle: "italic",
            }}
          >
            Le nombre sera calculé automatiquement après avoir tracé la ligne
          </div>
        )}
      </div>

      <div style={{ marginBottom: "24px" }}>
        <label
          style={{
            display: "block",
            marginBottom: "8px",
            fontWeight: "bold",
            color: "#2E2E2E",
          }}
        >
          Taille * :
        </label>

        {availableSizes.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {availableSizes.map((size: string) => {
              const sizeValue = parseFloat(size.replace(/[^0-9.]/g, ""));
              return (
                <label
                  key={size}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    cursor: "pointer",
                    padding: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                    backgroundColor:
                      elementLength === sizeValue ? "#e3f2fd" : "white",
                  }}
                >
                  <input
                    type="radio"
                    name="size"
                    value={sizeValue}
                    checked={elementLength === sizeValue}
                    onChange={() => setElementLength(sizeValue)}
                    style={{ marginRight: "8px" }}
                  />
                  <span style={{ color: "#2E2E2E" }}>{size}</span>
                </label>
              );
            })}
          </div>
        ) : (
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={elementLength || ""}
            onChange={(e) =>
              setElementLength(parseFloat(e.target.value) || null)
            }
            placeholder="Longueur en mètres"
            required
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #ddd",
              borderRadius: "4px",
              fontSize: "14px",
              color: "#2E2E2E",
              backgroundColor: "white",
              boxSizing: "border-box",
            }}
          />
        )}
      </div>

      {useAutoCalculation && (
        <div style={{ marginBottom: "16px" }}>
          <label
            style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: "bold",
              color: "#2E2E2E",
            }}
          >
            Largeur à bloquer (optionnel) :
          </label>
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={width || ""}
            onChange={(e) =>
              setWidth(e.target.value ? parseFloat(e.target.value) : null)
            }
            placeholder="Largeur en mètres (ex: 4)"
            style={{
              width: "100%",
              padding: "10px",
              border: "1px solid #ddd",
              borderRadius: "4px",
              fontSize: "14px",
              color: "#2E2E2E",
              backgroundColor: "white",
              boxSizing: "border-box",
            }}
          />
          <div
            style={{
              marginTop: "6px",
              fontSize: "12px",
              color: "#666",
              fontStyle: "italic",
            }}
          >
            Si spécifié, calcule aussi les équipements latéraux nécessaires
          </div>
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: "12px",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {currentPOI && (
          <Form method="POST" onSubmit={handleDelete}>
            <input type="hidden" name="intent" value="delete-poi" />
            <input type="hidden" name="poiId" value={poiId || ""} />
            <button
              type="submit"
              style={{
                padding: "10px 20px",
                border: "none",
                background: "#dc3545",
                color: "white",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "bold",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "#c82333")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "#dc3545")
              }
            >
              🗑️ Supprimer le point
            </button>
          </Form>
        )}
        <div style={{ display: "flex", gap: "12px", marginLeft: "auto" }}>
          <button
            type="button"
            onClick={handleCancel}
            style={{
              padding: "10px 20px",
              border: "1px solid #ddd",
              background: "white",
              color: "#2E2E2E",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "bold",
            }}
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={!type || (elements < 1 && !useAutoCalculation) || elementLength === null}
            onClick={() => {
              if (!type || (!useAutoCalculation && elements < 1) || elementLength === null) return;

              const selectedType = equipmentTypes.find((t) => t.value === type);
              if (!selectedType) return;

              const params = new URLSearchParams(searchParams);
              params.set("mode", "equipmentPlacement");
              params.set("eqType", selectedType.backendId.toString());
              params.set("eqElements", elements.toString());
              if (elementLength !== null) {
                params.set("eqLength", elementLength.toString());
              }
              params.set("poiId", poiId || "");
              
              // Ajouter les paramètres de calcul automatique
              if (useAutoCalculation) {
                params.set("eqAutoCalc", "true");
                // Trouver la taille formatée pour l'API
                const sizeStr = availableSizes.find((s: string) => 
                  parseFloat(s.replace(/[^0-9.]/g, "")) === elementLength
                ) || `${elementLength}m`;
                params.set("eqSize", sizeStr);
                if (width !== null && width > 0) {
                  params.set("eqWidth", width.toString());
                }
              }
              
              navigate(`/map?${params}`);
            }}
            style={{
              padding: "10px 20px",
              border: "none",
              background:
                type && (useAutoCalculation || elements >= 1) && elementLength !== null
                  ? "#8A33A6"
                  : "#ccc",
              color: "white",
              borderRadius: "4px",
              cursor: type && (useAutoCalculation || elements >= 1) && elementLength !== null ? "pointer" : "not-allowed",
              fontSize: "14px",
              fontWeight: "bold",
            }}
          >
            Placer sur la carte
          </button>
        </div>
      </div>
    </DraggableModal>
  );
}
