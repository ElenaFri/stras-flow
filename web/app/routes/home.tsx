import type { Route } from "./+types/home";
import { redirect, Form } from "react-router";
import { useState } from "react";

export function meta(_args: Route.MetaArgs) {
  return [
    { title: "Stras' Flow - Connexion" },
    { name: "description", content: "Planification d'événements à Strasbourg" },
  ];
}

// Fonction hash simple pour stocker le mot de passe localement
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function clientLoader() {
  // Vérifier si l'utilisateur est déjà authentifié
  if (sessionStorage.getItem("authenticated") === "true") {
    throw redirect("/projectSelection");
  }

  // Vérifier si un mot de passe existe déjà
  const hasPassword = localStorage.getItem("app_password_hash") !== null;
  return { hasPassword, error: null };
}

export async function clientAction({ request }: Route.ClientActionArgs) {
  const formData = await request.formData();
  const password = formData.get("password") as string;
  const isFirstTime = formData.get("isFirstTime") === "true";

  if (password.length < 6) {
    return {
      hasPassword: !isFirstTime,
      error: "Le mot de passe doit contenir au moins 6 caractères",
    };
  }

  const passwordHash = await hashPassword(password);

  if (isFirstTime) {
    // Première connexion : créer le mot de passe
    localStorage.setItem("app_password_hash", passwordHash);
    sessionStorage.setItem("authenticated", "true");
    throw redirect("/projectSelection");
  } else {
    // Connexions ultérieures : vérifier le mot de passe
    const storedHash = localStorage.getItem("app_password_hash");
    if (storedHash === passwordHash) {
      sessionStorage.setItem("authenticated", "true");
      throw redirect("/projectSelection");
    } else {
      return { hasPassword: true, error: "Mot de passe incorrect" };
    }
  }
}

export default function Home({ loaderData, actionData }: Route.ComponentProps) {
  const data = actionData || loaderData;
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #58A84C 0%, #7CB342 100%)",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
      }}
    >
      <div
        style={{
          background: "white",
          padding: "48px",
          borderRadius: "16px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
          maxWidth: "420px",
          width: "100%",
          margin: "20px",
        }}
      >
        {/* Logo et titre */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <img
            src="/icon.png"
            alt="Stras' Flow Logo"
            style={{
              width: "80px",
              height: "80px",
              marginBottom: "16px",
              display: "block",
              marginLeft: "auto",
              marginRight: "auto",
            }}
          />
          <h1
            style={{
              margin: "0 0 8px 0",
              fontSize: "32px",
              fontWeight: "700",
              color: "#2c3e50",
              letterSpacing: "-0.5px",
            }}
          >
            Stras' Flow
          </h1>
          <p
            style={{
              margin: 0,
              color: "#666",
              fontSize: "14px",
            }}
          >
            Planification d'événements à Strasbourg
          </p>
        </div>

        {/* Formulaire de connexion */}
        <Form method="POST">
          <input
            type="hidden"
            name="isFirstTime"
            value={data?.hasPassword ? "false" : "true"}
          />

          <div style={{ marginBottom: "24px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontSize: "14px",
                fontWeight: "600",
                color: "#333",
              }}
            >
              {data?.hasPassword
                ? "Mot de passe"
                : "Veuillez saisir un mot de passe"}
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={6}
                placeholder={
                  data?.hasPassword
                    ? "Entrez votre mot de passe"
                    : "Minimum 6 caractères"
                }
                autoFocus
                style={{
                  width: "100%",
                  padding: "12px 40px 12px 16px",
                  border: "2px solid #e0e0e0",
                  borderRadius: "8px",
                  fontSize: "16px",
                  outline: "none",
                  transition: "border-color 0.2s",
                  boxSizing: "border-box",
                  color: "#2c3e50",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#58A84C")}
                onBlur={(e) => (e.target.style.borderColor = "#e0e0e0")}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "20px",
                  padding: "4px",
                }}
                title={showPassword ? "Masquer" : "Afficher"}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {data?.error && (
            <div
              style={{
                marginBottom: "16px",
                padding: "12px",
                background: "#fee",
                border: "1px solid #fcc",
                borderRadius: "8px",
                color: "#c33",
                fontSize: "14px",
              }}
            >
              {data.error}
            </div>
          )}

          <button
            type="submit"
            style={{
              width: "100%",
              padding: "14px",
              background: "#8A33A6",
              color: "white",
              border: "none",
              borderRadius: "8px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: "pointer",
              transition: "background 0.2s",
              boxShadow: "0 2px 8px rgba(138, 51, 166, 0.3)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#7a2d94")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "#8A33A6")}
          >
            {data?.hasPassword ? "Se connecter" : "Créer et se connecter"}
          </button>
        </Form>

        {data?.hasPassword && (
          <p
            style={{
              marginTop: "24px",
              textAlign: "center",
              fontSize: "12px",
              color: "#999",
            }}
          >
            Mot de passe oublié ? Contactez l'administrateur
          </p>
        )}
      </div>
    </div>
  );
}
