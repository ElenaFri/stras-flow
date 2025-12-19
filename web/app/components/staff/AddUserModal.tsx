import React, { useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";
import { DraggableModal } from "~/components/common/DraggableModal";

interface AddUserModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export function AddUserModal({ onClose, onSuccess }: AddUserModalProps) {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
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
                    email: email.trim() || undefined,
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
        <DraggableModal
            isOpen={true}
            onClose={onClose}
            title="Nouvel agent"
            width="500px"
        >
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
                        Email
                    </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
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
        </DraggableModal>
    );
}
