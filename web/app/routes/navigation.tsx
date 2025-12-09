import { Outlet } from "react-router";
import { SideMenu } from "~/components/map/SideMenu";
import { useState } from "react";

/**
 * Layout principal avec menu de navigation partagé
 * Utilisé par toutes les routes de l'application
 */
export default function AppLayout() {
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);

    return (
        <>
            {/* Menu de navigation (fixed) */}
            <SideMenu onExpandedChange={setIsMenuExpanded} />
            
            {/* Contenu de la page avec marge pour le menu */}
            <div
                style={{
                    marginLeft: isMenuExpanded ? "200px" : "60px",
                    transition: "margin-left 0.3s ease",
                    minHeight: "100vh",
                    width: `calc(100vw - ${isMenuExpanded ? "200px" : "60px"})`
                }}
            >
                <Outlet context={{ isMenuExpanded }} />
            </div>
        </>
    );
}
