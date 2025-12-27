import React from "react";

interface EventModalWrapperProps {
  step: number;
  onClose: () => void;
  children: React.ReactNode;
}

export function EventModalWrapper({
  step,
  onClose,
  children,
}: EventModalWrapperProps) {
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
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: "12px",
          padding: "24px",
          maxWidth: "500px",
          width: "90%",
          maxHeight: "90vh",
          overflow: "auto",
          boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            background: "#C997EA",
            color: "#2E2E2E",
            padding: "16px",
            margin: "-24px -24px 20px -24px",
            borderRadius: "12px 12px 0 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>
            Nouvel événement - Étape {step}/4
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              padding: "0",
              color: "#2E2E2E",
              lineHeight: "1",
            }}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
