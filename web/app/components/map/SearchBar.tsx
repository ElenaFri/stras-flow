import type { FormEvent } from "react";

interface SearchBarProps {
    searchTerm: string;
    onSearchChange: (value: string) => void;
    onSubmit: (e: FormEvent) => void;
    onClear: () => void;
}

export function SearchBar({ searchTerm, onSearchChange, onSubmit, onClear }: SearchBarProps) {
    return (
        <div
            className="search-container"
            style={{
                position: "absolute",
                top: "10px",
                left: "60px",
                zIndex: 2000,
                background: "white",
                padding: "8px",
                borderRadius: "6px",
                boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                pointerEvents: "auto"
            }}
        >
            <form onSubmit={onSubmit} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <input
                        type="text"
                        placeholder="Recherche : 'pharmacie', 'jean rue', 'église'..."
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        onFocus={(e) => e.target.select()}
                        autoComplete="off"
                        style={{
                            padding: "6px 32px 6px 12px",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            fontSize: "14px",
                            width: "250px",
                            outline: "none",
                            pointerEvents: "auto",
                            color: "black",
                            backgroundColor: "white"
                        }}
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={onClear}
                            style={{
                                position: "absolute",
                                right: "6px",
                                background: "transparent",
                                border: "none",
                                cursor: "pointer",
                                fontSize: "18px",
                                color: "#999",
                                padding: "0 4px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                            title="Effacer"
                        >
                            ✕
                        </button>
                    )}
                </div>
                <button
                    type="submit"
                    style={{
                        padding: "8px 14px",
                        background: "#C997EA",
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontSize: "22px",
                        lineHeight: "1",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}
                >
                    🔍
                </button>
            </form>
        </div>
    );
}
