import {
  Form,
  useNavigate,
  useSearchParams,
  useNavigation,
  redirect,
  useOutletContext,
} from "react-router";
import type { Route } from "./+types/map.attention-point.new";
import { useState, useMemo } from "react";
import { findNearestAddress } from "../components/map/utils/reverseGeocoding";
import { API_BASE_URL } from "../components/map/constants";

export async function loader({ request: _request }: Route.LoaderArgs) {
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  const url = new URL(request.url);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create-attention-point") {
    const eventId = formData.get("eventId");
    const name = formData.get("name");
    const lat = formData.get("lat");
    const lon = formData.get("lon");
    const address = formData.get("address");
    const comment = formData.get("comment");

    if (!name || !lat || !lon || !eventId) {
      throw new Error("Nom, latitude, longitude et événement sont requis");
    }

    const response = await fetch(`${API_BASE_URL}/attention-points`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        eventId: parseInt(eventId as string),
        lat: parseFloat(lat as string),
        lon: parseFloat(lon as string),
        address: address || "",
        comment: comment || "",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Erreur lors de la création du point d'attention: ${errorText}`,
      );
    }

    // Rediriger vers /map
    const params = new URLSearchParams(url.searchParams);
    params.delete("lat");
    params.delete("lon");
    params.delete("mode");
    params.set("attentionPointCreated", "true");
    return redirect(`/map?${params}`);
  }

  return null;
}

export default function AttentionPointNewModal() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const navigation = useNavigation();

  const { osmFeatures } = useOutletContext<{ osmFeatures: any }>();

  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");
  const eventId = searchParams.get("eventId");

  const detectedAddress = useMemo(() => {
    if (lat && lon && osmFeatures?.features) {
      const latNum = parseFloat(lat);
      const lonNum = parseFloat(lon);
      return findNearestAddress(latNum, lonNum, osmFeatures.features);
    }
    return "";
  }, [lat, lon, osmFeatures]);

  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [manualAddress, setManualAddress] = useState<string | null>(null);

  const address = manualAddress !== null ? manualAddress : detectedAddress || "";

  const handleCancel = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("lat");
    params.delete("lon");
    navigate("/map?" + params.toString());
  };

  if (!lat || !lon) {
    return null;
  }

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 3000,
      }}
    >
      <div
        style={{
          position: "relative",
          background: "white",
          borderRadius: "8px",
          minWidth: "400px",
          maxWidth: "90%",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "#FF6B00",
            color: "white",
            padding: "16px 20px",
            fontSize: "18px",
            fontWeight: "600",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span style={{ fontSize: "24px" }}>!</span>
          Créer un point d'attention
        </div>

        {/* Body */}
        <Form method="post" style={{ padding: "20px" }}>
          <input type="hidden" name="intent" value="create-attention-point" />
          <input type="hidden" name="lat" value={lat} />
          <input type="hidden" name="lon" value={lon} />
          <input type="hidden" name="eventId" value={eventId || ""} />

          <div style={{ marginBottom: "16px" }}>
            <label
              htmlFor="name"
              style={{
                display: "block",
                marginBottom: "6px",
                fontSize: "14px",
                fontWeight: "500",
                color: "#333",
              }}
            >
              Nom du point d'attention *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              placeholder="Ex: Intersection dangereuse"
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #ddd",
                borderRadius: "4px",
                fontSize: "14px",
                color: "#000",
              }}
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label
              htmlFor="address"
              style={{
                display: "block",
                marginBottom: "6px",
                fontSize: "14px",
                fontWeight: "500",
                color: "#333",
              }}
            >
              Adresse
              {detectedAddress && " (détectée automatiquement)"}
            </label>
            <input
              type="text"
              id="address"
              name="address"
              value={address}
              onChange={(e) => setManualAddress(e.target.value)}
              placeholder="Adresse du point"
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #ddd",
                borderRadius: "4px",
                fontSize: "14px",
                color: "#000",
              }}
            />
          </div>

          <div style={{ marginBottom: "16px" }}>
            <label
              htmlFor="comment"
              style={{
                display: "block",
                marginBottom: "6px",
                fontSize: "14px",
                fontWeight: "500",
                color: "#333",
              }}
            >
              Description / Commentaire
            </label>
            <textarea
              id="comment"
              name="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ex: Attention à la circulation dense, prévoir du personnel pour guider..."
              rows={4}
              style={{
                width: "100%",
                padding: "10px",
                border: "1px solid #ddd",
                borderRadius: "4px",
                fontSize: "14px",
                fontFamily: "inherit",
                resize: "vertical",
                color: "#000",
              }}
            />
          </div>

          {/* Footer avec boutons */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "flex-end",
              marginTop: "24px",
            }}
          >
            <button
              type="button"
              onClick={handleCancel}
              style={{
                padding: "10px 20px",
                background: "#f5f5f5",
                border: "1px solid #ddd",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "500",
                color: "#666",
              }}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!name || navigation.state === "submitting"}
              style={{
                padding: "10px 20px",
                background: name ? "#FF6B00" : "#ccc",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: name ? "pointer" : "not-allowed",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              {navigation.state === "submitting"
                ? "Création..."
                : "Créer le point d'attention"}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
}
