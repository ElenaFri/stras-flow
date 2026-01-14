import { Link, useLocation, useNavigate, useSearchParams, Form, useSubmit } from "react-router";
import {
  Map,
  Users,
  CalendarCheck,
  ArrowLeft,
  LogOut,
  QrCode,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowDownLeft,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState, CSSProperties } from "react";
import { toast } from "~/utils/toast";

interface SideMenuProps {
  onExpandedChange?: (expanded: boolean) => void;
}

interface MenuItem {
  path: string;
  icon: any;
  title: string;
}

const getMenuItemStyle = (isActive: boolean): CSSProperties => ({
  width: "100%",
  height: "40px",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  paddingLeft: "10px",
  paddingRight: "10px",
  textDecoration: "none",
  border: "none",
  borderRadius: "8px",
  backgroundColor: isActive ? "#8A33A6" : "transparent",
  transition: "all 0.2s",
  cursor: "pointer",
  color: "white",
  fontSize: "14px",
  fontWeight: "500",
  whiteSpace: "nowrap",
  overflow: "hidden",
});

const getSubMenuItemStyle = (isActive: boolean): CSSProperties => ({
  width: "100%",
  height: "35px",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  paddingLeft: "10px",
  textDecoration: "none",
  borderRadius: "6px",
  backgroundColor: isActive ? "#6B2880" : "transparent",
  transition: "all 0.2s",
  cursor: "pointer",
  color: "white",
  fontSize: "13px",
  whiteSpace: "nowrap",
  overflow: "hidden",
  marginBottom: "3px",
});

export function SideMenu({ onExpandedChange }: SideMenuProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const submit = useSubmit();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSmartphoneOpen, setIsSmartphoneOpen] = useState(false);

  const eventId = searchParams.get("eventId");

  const handleExpand = (expanded: boolean) => {
    setIsExpanded(expanded);
    onExpandedChange?.(expanded);
  };

  const handleBack = () => navigate("/projectSelection");
  const handleLogout = () => {
    sessionStorage.removeItem("authenticated");
    sessionStorage.removeItem("selectedEventId");
    navigate("/");
  };

  const menuItems: MenuItem[] = [
    { path: "/map", icon: Map, title: "Carte" },
    { path: "/staff", icon: Users, title: "Équipes" },
    { path: "/securityCalendar", icon: CalendarCheck, title: "Plannings" },
  ];

  const getLinkPath = (path: string, mode?: string) => {
    const params = new URLSearchParams();
    if (eventId) params.set("eventId", eventId);
    if (mode) params.set("mode", mode);
    return params.toString() ? `${path}?${params}` : path;
  };

  const isSmartphoneActive = location.pathname === "/dataTransfer";
  const mode = searchParams.get("mode");

  return (
    <nav
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        height: "100vh",
        width: isExpanded ? "200px" : "60px",
        backgroundColor: "#2C2C2C",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        paddingTop: "20px",
        paddingLeft: "10px",
        paddingRight: "10px",
        gap: "20px",
        zIndex: 2500,
        boxShadow: "2px 0 10px rgba(0, 0, 0, 0.1)",
        transition: "width 0.3s ease",
      }}
      onMouseEnter={() => handleExpand(true)}
      onMouseLeave={() => handleExpand(false)}
    >
      {/* Menu items standards */}
      {menuItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={getLinkPath(item.path)}
            style={getMenuItemStyle(isActive)}
            onMouseEnter={(e) => !isActive && (e.currentTarget.style.backgroundColor = "#3C3C3C")}
            onMouseLeave={(e) => !isActive && (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <item.icon size={20} color="white" style={{ flexShrink: 0 }} />
            {isExpanded && <span>{item.title}</span>}
          </Link>
        );
      })}

      {/* Menu Smartphone avec sous-menu */}
      <div style={{ width: "100%" }}>
        <button
          onClick={() => setIsSmartphoneOpen(!isSmartphoneOpen)}
          style={getMenuItemStyle(isSmartphoneActive)}
          onMouseEnter={(e) => !isSmartphoneActive && (e.currentTarget.style.backgroundColor = "#3C3C3C")}
          onMouseLeave={(e) => !isSmartphoneActive && (e.currentTarget.style.backgroundColor = "transparent")}
        >
          <QrCode size={20} color="white" style={{ flexShrink: 0 }} />
          {isExpanded && (
            <>
              <span style={{ flex: 1 }}>Smartphone</span>
              {isSmartphoneOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </>
          )}
        </button>

        {/* Sous-menu */}
        {isExpanded && isSmartphoneOpen && (
          <div style={{ paddingLeft: "20px", marginTop: "5px" }}>
            <Link
              to={getLinkPath("/dataTransfer", "send")}
              style={getSubMenuItemStyle(isSmartphoneActive && mode === "send")}
              onMouseEnter={(e) => !(isSmartphoneActive && mode === "send") && (e.currentTarget.style.backgroundColor = "#3C3C3C")}
              onMouseLeave={(e) => !(isSmartphoneActive && mode === "send") && (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <ArrowRight size={16} color="white" style={{ flexShrink: 0 }} />
              Partir en mission
            </Link>

            <Link
              to={getLinkPath("/dataTransfer", "receive")}
              style={getSubMenuItemStyle(isSmartphoneActive && mode === "receive")}
              onMouseEnter={(e) => !(isSmartphoneActive && mode === "receive") && (e.currentTarget.style.backgroundColor = "#3C3C3C")}
              onMouseLeave={(e) => !(isSmartphoneActive && mode === "receive") && (e.currentTarget.style.backgroundColor = "transparent")}
            >
              <ArrowDownLeft size={16} color="white" style={{ flexShrink: 0 }} />
              Retour
            </Link>
          </div>
        )}
      </div>

      {/* Boutons en bas du menu */}
      <div
        style={{
          marginTop: "auto",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          paddingBottom: "20px",
        }}
      >
        {/* Bouton Modifier l'événement */}
        {eventId && (
          <Link
            to={getLinkPath(`/map/events/${eventId}/edit`)}
            style={getMenuItemStyle(location.pathname === `/map/events/${eventId}/edit`)}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#3C3C3C")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <Pencil size={20} color="white" style={{ flexShrink: 0 }} />
            {isExpanded && <span>Modifier</span>}
          </Link>
        )}

        {/* Bouton Supprimer l'événement */}
        {eventId && (
          <button
            type="button"
            onClick={async () => {
              if (await toast.confirm("Supprimer cet événement ?")) {
                const formData = new FormData();
                formData.append("intent", "delete-event");
                formData.append("eventId", eventId);
                submit(formData, { method: "post", action: "/map" });
              }
            }}
            style={{ ...getMenuItemStyle(false), color: "#ff6b6b" }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#3C3C3C")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <Trash2 size={20} color="#ff6b6b" style={{ flexShrink: 0 }} />
            {isExpanded && <span>Supprimer</span>}
          </button>
        )}

        {/* Séparateur */}
        <div
          style={{
            height: "1px",
            backgroundColor: "#555",
            margin: "10px 0",
          }}
        />

        <button
          onClick={handleBack}
          style={getMenuItemStyle(false)}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#3C3C3C")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
        >
          <ArrowLeft size={20} color="white" style={{ flexShrink: 0 }} />
          {isExpanded && <span>Retour</span>}
        </button>

        <button
          onClick={handleLogout}
          style={{ ...getMenuItemStyle(false), color: "#ff6b6b" }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#3C3C3C")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
        >
          <LogOut size={20} color="#ff6b6b" style={{ flexShrink: 0 }} />
          {isExpanded && <span>Déconnexion</span>}
        </button>
      </div>
    </nav>
  );
}
