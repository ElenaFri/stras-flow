import { redirect } from "react-router";
import type { Route } from "./+types/security-calendar";
import { SideMenu } from "~/components/map/SideMenu";

export function meta() {
    return [
        { title: "Interventions - Stras' Flow" },
        { name: "description", content: "Calendrier des interventions de sécurité" },
    ];
}

export async function clientLoader() {
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }
    return {};
}

export default function SecurityCalendarPage() {
    return (
        <>
            <SideMenu />
            <div style={{
                minHeight: "100vh",
                backgroundColor: "#58A84C",
                padding: "2rem",
                paddingLeft: "80px"
            }}>
                <div style={{
                    maxWidth: "1200px",
                    margin: "0 auto"
                }}>
                    <h1 style={{
                        fontSize: "2rem",
                        fontWeight: "bold",
                        marginBottom: "2rem",
                        color: "#C997EA"
                    }}>
                        Interventions
                    </h1>

                    <div style={{
                        padding: "3rem",
                        textAlign: "center",
                        backgroundColor: "white",
                        borderRadius: "8px",
                        color: "#666"
                    }}>
                        Calendrier des interventions à venir...
                    </div>
                </div>
            </div>
        </>
    );
}
