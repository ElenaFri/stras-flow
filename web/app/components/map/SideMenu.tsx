import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Map, Users, CalendarCheck, QrCode, ArrowLeft, LogOut } from "lucide-react";
import { useState } from "react";

interface SideMenuProps {
    onExpandedChange?: (expanded: boolean) => void;
}

export function SideMenu({ onExpandedChange }: SideMenuProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [isExpanded, setIsExpanded] = useState(false);

    // Récupérer l'eventId depuis l'URL actuelle
    const eventId = searchParams.get('eventId');

    const handleExpand = (expanded: boolean) => {
        setIsExpanded(expanded);
        onExpandedChange?.(expanded);
    };

    const handleBack = () => {
        navigate("/projectSelection");
    };

    const handleLogout = () => {
        sessionStorage.removeItem('authenticated');
        sessionStorage.removeItem('selectedEventId');
        navigate("/");
    };

    const menuItems = [
        {
            path: "/map",
            icon: Map,
            title: "Carte"
        },
        {
            path: "/staff",
            icon: Users,
            title: "Équipes"
        },
        {
            path: "/securityCalendar",
            icon: CalendarCheck,
            title: "Plannings"
        },
        {
            path: "/dataTransfer",
            icon: QrCode,
            title: "Envoi de données"
        },
        {
            path: "/dataExport",
            icon: QrCode,
            title: "Export de données"
        }
    ];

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
                transition: "width 0.3s ease"
            }}
            onMouseEnter={() => handleExpand(true)}
            onMouseLeave={() => handleExpand(false)}
        >
            {menuItems.map((item) => {
                const isActive = location.pathname === item.path;
                // Ajouter eventId à l'URL si disponible
                const linkPath = eventId ? `${item.path}?eventId=${eventId}` : item.path;

                return (
                    <Link
                        key={item.path}
                        to={linkPath}
                        style={{
                            width: "100%",
                            height: "40px",
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            paddingLeft: "10px",
                            paddingRight: "10px",
                            textDecoration: "none",
                            borderRadius: "8px",
                            backgroundColor: isActive ? "#8A33A6" : "transparent",
                            transition: "all 0.2s",
                            cursor: "pointer",
                            color: "white",
                            fontSize: "14px",
                            fontWeight: "500",
                            whiteSpace: "nowrap",
                            overflow: "hidden"
                        }}
                        onMouseEnter={(e) => {
                            if (!isActive) {
                                e.currentTarget.style.backgroundColor = "#3C3C3C";
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (!isActive) {
                                e.currentTarget.style.backgroundColor = "transparent";
                            }
                        }}
                    >
                        <item.icon size={20} color="white" style={{ flexShrink: 0 }} />
                        {isExpanded && <span>{item.title}</span>}
                    </Link>
                );
            })}

            {/* Boutons en bas du menu */}
            <div style={{
                marginTop: "auto",
                width: "100%",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                paddingBottom: "20px"
            }}>
                {/* Bouton Retour */}
                <button
                    onClick={handleBack}
                    style={{
                        width: "100%",
                        height: "40px",
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        paddingLeft: "10px",
                        paddingRight: "10px",
                        border: "none",
                        borderRadius: "8px",
                        backgroundColor: "transparent",
                        transition: "all 0.2s",
                        cursor: "pointer",
                        color: "white",
                        fontSize: "14px",
                        fontWeight: "500",
                        whiteSpace: "nowrap",
                        overflow: "hidden"
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#3C3C3C";
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                    }}
                >
                    <ArrowLeft size={20} color="white" style={{ flexShrink: 0 }} />
                    {isExpanded && <span>Retour</span>}
                </button>

                {/* Bouton Déconnexion */}
                <button
                    onClick={handleLogout}
                    style={{
                        width: "100%",
                        height: "40px",
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        paddingLeft: "10px",
                        paddingRight: "10px",
                        border: "none",
                        borderRadius: "8px",
                        backgroundColor: "transparent",
                        transition: "all 0.2s",
                        cursor: "pointer",
                        color: "#ff6b6b",
                        fontSize: "14px",
                        fontWeight: "500",
                        whiteSpace: "nowrap",
                        overflow: "hidden"
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#3C3C3C";
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                    }}
                >
                    <LogOut size={20} color="#ff6b6b" style={{ flexShrink: 0 }} />
                    {isExpanded && <span>Déconnexion</span>}
                </button>
            </div>
        </nav>
    );
}
