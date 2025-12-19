import { useRef, type ReactNode } from "react";

interface DraggableModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    width?: string;
    maxHeight?: string;
}

export function DraggableModal({
    isOpen,
    onClose,
    title,
    children,
    width = "600px",
    maxHeight = "90vh"
}: DraggableModalProps) {
    const modalRef = useRef<HTMLDivElement>(null);
    const offsetRef = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        const modal = modalRef.current;
        if (!modal) return;

        const rect = modal.getBoundingClientRect();
        offsetRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };

        // Retirer le transform et définir la position absolue
        modal.style.transform = "none";
        modal.style.left = `${rect.left}px`;
        modal.style.top = `${rect.top}px`;

        const handleMouseMove = (e: MouseEvent) => {
            modal.style.left = `${e.clientX - offsetRef.current.x}px`;
            modal.style.top = `${e.clientY - offsetRef.current.y}px`;
        };

        const handleMouseUp = () => {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        };

        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);
    };

    if (!isOpen) return null;

    return (
        <>
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999 }} onClick={onClose} />
            <div
                ref={modalRef}
                onClick={(e) => e.stopPropagation()}
                style={{
                    position: "fixed",
                    left: "50%",
                    top: "50%",
                    transform: "translate(-50%, -50%)",
                    width,
                    maxWidth: "90vw",
                    maxHeight,
                    background: "white",
                    borderRadius: "8px",
                    boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
                    zIndex: 10000,
                    display: "flex",
                    flexDirection: "column"
                }}
            >
                <div
                    onMouseDown={handleMouseDown}
                    style={{
                        padding: "1rem 1.5rem",
                        background: "#8A33A6",
                        color: "white",
                        borderRadius: "8px 8px 0 0",
                        cursor: "grab",
                        userSelect: "none",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center"
                    }}
                >
                    <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 600 }}>{title}</h2>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                        }}
                        style={{
                            background: "none",
                            border: "none",
                            fontSize: "1.5rem",
                            color: "white",
                            cursor: "pointer",
                            padding: 0,
                            width: "32px",
                            height: "32px"
                        }}
                    >
                        ×
                    </button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "1.5rem" }}>{children}</div>
            </div>
        </>
    );
}
