import React from "react";

interface User {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    address?: string;
    teams?: Array<{ id: number; number: number; name: string }>;
}

interface UserListItemProps {
    user: User;
    isSelected: boolean;
    isEditing: boolean;
    onSelect: () => void;
    onStartEdit: () => void;
    onCancelEdit: () => void;
    onSave: (updates: Partial<User>) => Promise<void>;
    onDelete: () => void;
}

export function UserListItem({
    user,
    isSelected,
    isEditing,
    onSelect,
    onStartEdit,
    onCancelEdit,
    onSave,
    onDelete
}: UserListItemProps) {
    const [editingField, setEditingField] = React.useState<string | null>(null);
    const [editValue, setEditValue] = React.useState("");
    const [isDeleting, setIsDeleting] = React.useState(false);

    const startEditing = (field: string, currentValue: string) => {
        if (!isEditing) return; // Ne permet l'édition que si le mode édition est activé
        setEditingField(field);
        setEditValue(currentValue || "");
    };

    const saveField = async () => {
        if (!editingField) return;

        const updateData: Partial<User> = {
            [editingField]: editValue
        };

        await onSave(updateData);
        setEditingField(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveField();
        } else if (e.key === 'Escape') {
            setEditingField(null);
            setEditValue("");
            onCancelEdit();
        }
    };

    const handleDelete = async () => {
        if (window.confirm(`Êtes-vous sûr de vouloir retirer ${user.firstName} ${user.lastName} de la liste des agents ?`)) {
            setIsDeleting(true);
            await onDelete();
        }
    };

    return (
        <div
            style={{
                position: "relative",
                padding: isSelected ? "0.75rem 1rem" : "0.5rem 1rem",
                borderBottom: "1px solid #e0e0e0",
                cursor: isSelected ? "default" : "pointer",
                backgroundColor: isSelected ? "#f9f9f9" : "transparent",
                transition: "all 0.2s ease"
            }}
            onMouseEnter={(e) => {
                if (!isSelected) {
                    e.currentTarget.style.backgroundColor = "#f5f5f5";
                }
            }}
            onMouseLeave={(e) => {
                if (!isSelected) {
                    e.currentTarget.style.backgroundColor = "transparent";
                }
            }}
        >
            <div>
                {/* Vue compacte ou détaillée selon l'état */}
                {!isSelected ? (
                    /* Vue compacte cliquable */
                    <div 
                        onClick={onSelect} 
                        style={{ 
                            display: "flex", 
                            justifyContent: "space-between", 
                            alignItems: "center",
                            cursor: "pointer"
                        }}
                    >
                        <div style={{ fontWeight: 500, color: "#000" }}>
                            {user.lastName.toUpperCase()} {user.firstName}
                        </div>
                        <div style={{ fontSize: "0.85rem", color: "#666" }}>
                            {user.teams && user.teams.length > 0 
                                ? user.teams.map(t => t.name).join(", ") 
                                : "Non assigné"}
                        </div>
                    </div>
                ) : (
                    /* Vue détaillée */
                <div onDoubleClick={() => !isEditing && onSelect()}>
                    {/* Header avec nom et boutons */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                        {editingField === 'lastName' ? (
                            <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={saveField}
                                autoFocus
                                style={{
                                    flex: 1,
                                    padding: "0.5rem",
                                    border: "2px solid #C997EA",
                                    borderRadius: "4px",
                                    fontSize: "1rem",
                                    fontWeight: "500",
                                    color: "#000"
                                }}
                            />
                        ) : editingField === 'firstName' ? (
                            <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={saveField}
                                autoFocus
                                style={{
                                    flex: 1,
                                    padding: "0.5rem",
                                    border: "2px solid #C997EA",
                                    borderRadius: "4px",
                                    fontSize: "1rem",
                                    fontWeight: "500",
                                    color: "#000"
                                }}
                            />
                        ) : (
                            <h3 
                                onClick={() => {
                                    if (isEditing) {
                                        // Éditer le nom ou prénom selon où on clique
                                        const name = prompt("Modifier (L pour Nom, F pour Prénom):", "L");
                                        if (name === "L") startEditing('lastName', user.lastName);
                                    else if (name === "F") startEditing('firstName', user.firstName);
                                    }
                                }}
                                style={{ 
                                    margin: 0, 
                                    fontSize: "1.1rem",
                                    color: "#000",
                                    cursor: isEditing ? "text" : "default",
                                    padding: "0.25rem",
                                    borderRadius: "4px",
                                    transition: "background-color 0.2s"
                                }}
                                onMouseEnter={(e) => isEditing && (e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                            >
                                {user.lastName.toUpperCase()} {user.firstName}
                            </h3>
                        )}

                        {/* Boutons modifier/supprimer - round style */}
                        <div style={{ display: "flex", gap: "0.5rem", marginLeft: "1rem" }}>
                            {!isEditing ? (
                                <button
                                    onClick={onStartEdit}
                                    disabled={isDeleting}
                                    style={{
                                        width: "32px",
                                        height: "32px",
                                        borderRadius: "50%",
                                        backgroundColor: "rgba(0, 0, 0, 0.1)",
                                        border: "none",
                                        cursor: isDeleting ? "not-allowed" : "pointer",
                                        fontSize: "1.2rem",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        transition: "background-color 0.2s",
                                        opacity: isDeleting ? 0.5 : 1
                                    }}
                                    onMouseEnter={(e) => !isDeleting && (e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.2)")}
                                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.1)")}
                                    title="Modifier"
                                >
                                    ✏️
                                </button>
                            ) : (
                                <button
                                    onClick={onCancelEdit}
                                    disabled={editingField !== null}
                                    style={{
                                        width: "32px",
                                        height: "32px",
                                        borderRadius: "50%",
                                        backgroundColor: "rgba(0, 0, 0, 0.1)",
                                        border: "none",
                                        cursor: editingField !== null ? "not-allowed" : "pointer",
                                        fontSize: "1.2rem",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        transition: "background-color 0.2s",
                                        opacity: editingField !== null ? 0.5 : 1
                                    }}
                                    onMouseEnter={(e) => editingField === null && (e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.2)")}
                                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.1)")}
                                    title="Terminer la modification"
                                >
                                    ✓
                                </button>
                            )}
                            <button
                                onClick={handleDelete}
                                disabled={isDeleting}
                                style={{
                                    width: "32px",
                                    height: "32px",
                                    borderRadius: "50%",
                                    backgroundColor: "rgba(0, 0, 0, 0.1)",
                                    border: "none",
                                    cursor: isDeleting ? "not-allowed" : "pointer",
                                    fontSize: "1.2rem",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    transition: "background-color 0.2s",
                                    opacity: isDeleting ? 0.5 : 1
                                }}
                                onMouseEnter={(e) => !isDeleting && (e.currentTarget.style.backgroundColor = "rgba(255, 0, 0, 0.2)")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.1)")}
                                title="Retirer de la liste"
                            >
                                ✕
                            </button>
                        </div>
                    </div>

                    {/* Détails */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", fontSize: "0.9rem" }}>
                        {/* Email */}
                        {editingField === 'email' ? (
                            <input
                                type="email"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={saveField}
                                autoFocus
                                style={{
                                    padding: "0.3rem",
                                    border: "2px solid #C997EA",
                                    borderRadius: "4px",
                                    fontSize: "0.9rem",
                                    color: "#000"
                                }}
                            />
                        ) : (
                            <div 
                                onClick={() => startEditing('email', user.email || '')}
                                style={{
                                    color: user.email ? "#000" : "#999",
                                    cursor: isEditing ? "text" : "default",
                                    padding: "0.15rem",
                                    borderRadius: "4px",
                                    transition: "background-color 0.2s"
                                }}
                                onMouseEnter={(e) => isEditing && (e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                            >
                                <strong>📧 Email :</strong> {user.email || "Cliquer pour ajouter"}
                            </div>
                        )}

                        {/* Téléphone */}
                        {editingField === 'phone' ? (
                            <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={saveField}
                                autoFocus
                                style={{
                                    padding: "0.5rem",
                                    border: "2px solid #C997EA",
                                    borderRadius: "4px",
                                    fontSize: "0.95rem",
                                    color: "#000"
                                }}
                            />
                        ) : (
                            <div 
                                onClick={() => startEditing('phone', user.phone || '')}
                                style={{
                                    color: user.phone ? "#000" : "#999",
                                    cursor: isEditing ? "text" : "default",
                                    padding: "0.15rem",
                                    borderRadius: "4px",
                                    transition: "background-color 0.2s"
                                }}
                                onMouseEnter={(e) => isEditing && (e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                            >
                                <strong>📞 Téléphone :</strong> {user.phone || "Cliquer pour ajouter"}
                            </div>
                        )}

                        {/* Adresse */}
                        {editingField === 'address' ? (
                            <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={saveField}
                                autoFocus
                                style={{
                                    padding: "0.5rem",
                                    border: "2px solid #C997EA",
                                    borderRadius: "4px",
                                    fontSize: "0.95rem",
                                    color: "#000"
                                }}
                            />
                        ) : (
                            <div 
                                onClick={() => startEditing('address', user.address || '')}
                                style={{
                                    color: user.address ? "#000" : "#999",
                                    cursor: isEditing ? "text" : "default",
                                    padding: "0.25rem",
                                    borderRadius: "4px",
                                    transition: "background-color 0.2s"
                                }}
                                onMouseEnter={(e) => isEditing && (e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                            >
                                <strong>📍 Adresse :</strong> {user.address || "Cliquer pour ajouter"}
                            </div>
                        )}

                        {user.teams && user.teams.length > 0 && (
                            <div style={{ marginTop: "0.5rem", color: "#666", fontStyle: "italic" }}>
                                Membre de : {user.teams.map(t => t.name).join(", ")}
                            </div>
                        )}
                    </div>
                </div>
                )}
            </div>
        </div>
    );
}
