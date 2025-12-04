import { Link, useLocation } from "react-router";
import { Map, Users, CalendarCheck, QrCode } from "lucide-react";
import { useState } from "react";

interface SideMenuProps {
    onExpandedChange?: (expanded: boolean) => void;
}

export function SideMenu({ onExpandedChange }: SideMenuProps) {
    const location = useLocation();
    const [isExpanded, setIsExpanded] = useState(false);
    
    const handleExpand = (expanded: boolean) => {
        setIsExpanded(expanded);
        onExpandedChange?.(expanded);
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
            title: "Personnels"
        },
        {
            path: "/security-calendar",
            icon: CalendarCheck,
            title: "Interventions"
        },
        {
            path: "/data-transfer",
            icon: QrCode,
            title: "Envoi de données"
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
                zIndex: 1000,
                boxShadow: "2px 0 10px rgba(0, 0, 0, 0.1)",
                transition: "width 0.3s ease"
            }}
            onMouseEnter={() => handleExpand(true)}
            onMouseLeave={() => handleExpand(false)}
        >
            {menuItems.map((item) => {
                const isActive = location.pathname === item.path;
                
                return (
                    <Link
                        key={item.path}
                        to={item.path}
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
        </nav>
    );
}
