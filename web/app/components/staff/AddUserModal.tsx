import React, { useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";

interface AddUserModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export function AddUserModal({ onClose, onSuccess }: AddUserModalProps) {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!firstName.trim() || !lastName.trim()) {
            alert("Le prénom et le nom sont obligatoires");
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_BASE_URL}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    firstName: firstName.trim(),
                    lastName: lastName.trim(),
                    phone: phone.trim() || undefined,
                    address: address.trim() || undefined
                })
            });

            if (response.ok) {
                onSuccess();
            } else {
                alert("Erreur lors de la création de l'utilisateur");
            }
        } catch (error) {
            console.error('Erreur:', error);
            alert("Erreur lors de la création de l'utilisateur");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0, 0, 0, 0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000
            }}
            onClick={onClose}
        >
            <div
                style={{
                    backgroundColor: "white",
                    borderRadius: "8px",
                    width: "90%",
                    maxWidth: "500px",
                    maxHeight: "90vh",
                    overflow: "hidden",
                    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)"
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header rose */}
                <div style={{
                    backgroundColor: "#C997EA",
                    padding: "1rem 2rem",
                    borderBottom: "1px solid #ddd"
                }}>
                    <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
                        Nouvel agent
                    </h2>
                </div>

                {/* Contenu scrollable */}
                <div style={{
                    padding: "2rem",
                    overflowY: "auto",
                    maxHeight: "calc(90vh - 80px)"
                }}>
                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: "1rem" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "500", color: "#000" }}>
                            Prénom *
                        </label>
                        <input
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            required
                            style={{
                                width: "100%",
                                padding: "0.5rem",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                fontSize: "1rem",
                                color: "#000"
                            }}
                        />
                    </div>

                    <div style={{ marginBottom: "1rem" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "500", color: "#000" }}>
                            Nom *
                        </label>
                        <input
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            required
                            style={{
                                width: "100%",
                                padding: "0.5rem",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                fontSize: "1rem",
                                color: "#000"
                            }}
                        />
                    </div>

                    <div style={{ marginBottom: "1rem" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "500", color: "#000" }}>
                            Téléphone
                        </label>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "0.5rem",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                fontSize: "1rem",
                                color: "#000"
                            }}
                        />
                    </div>

                    <div style={{ marginBottom: "1.5rem" }}>
                        <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "500", color: "#000" }}>
                            Adresse
                        </label>
                        <input
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "0.5rem",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                fontSize: "1rem",
                                color: "#000"
                            }}
                        />
                    </div>

                    <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            style={{
                                padding: "0.5rem 1rem",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                backgroundColor: "white",
                                color: "#000",
                                fontWeight: "bold",
                                cursor: isSubmitting ? "not-allowed" : "pointer",
                                opacity: isSubmitting ? 0.5 : 1
                            }}
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            style={{
                                padding: "0.5rem 1rem",
                                border: "none",
                                borderRadius: "4px",
                                backgroundColor: "#8A33A6",
                                color: "white",
                                fontWeight: "bold",
                                cursor: isSubmitting ? "not-allowed" : "pointer",
                                opacity: isSubmitting ? 0.5 : 1
                            }}
                        >
                            {isSubmitting ? "Création..." : "Ajouter"}
                        </button>
                    </div>
                </form>
                </div>
            </div>
        </div>
    );
}
