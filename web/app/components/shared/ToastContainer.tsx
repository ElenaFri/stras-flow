import { useState, useEffect } from "react";
import { Toast, type ToastType } from "./Toast";
import { ConfirmToast } from "./ConfirmToast";
import type { ToastEvent, ConfirmEvent } from "~/utils/toast";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ConfirmItem {
  id: number;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirm, setConfirm] = useState<ConfirmItem | null>(null);

  useEffect(() => {
    const handleToast = (event: Event) => {
      const { message, type } = (event as CustomEvent<ToastEvent>).detail;
      const id = Date.now();
      setToasts((prev) => [...prev, { id, message, type }]);
    };

    const handleConfirm = (event: Event) => {
      const { message, onConfirm, onCancel } = (event as CustomEvent<ConfirmEvent>).detail;
      const id = Date.now();
      setConfirm({ id, message, onConfirm, onCancel });
    };

    window.addEventListener("show-toast", handleToast);
    window.addEventListener("show-confirm", handleConfirm);
    
    return () => {
      window.removeEventListener("show-toast", handleToast);
      window.removeEventListener("show-confirm", handleConfirm);
    };
  }, []);

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  const handleConfirmAction = () => {
    if (confirm) {
      confirm.onConfirm();
      setConfirm(null);
    }
  };

  const handleCancelAction = () => {
    if (confirm) {
      confirm.onCancel();
      setConfirm(null);
    }
  };

  return (
    <>
      {toasts.map((toast, index) => (
        <div
          key={toast.id}
          style={{
            position: "fixed",
            bottom: `${24 + index * 80}px`,
            right: "24px",
            zIndex: 99999,
          }}
        >
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => removeToast(toast.id)}
          />
        </div>
      ))}
      {confirm && (
        <ConfirmToast
          message={confirm.message}
          onConfirm={handleConfirmAction}
          onCancel={handleCancelAction}
        />
      )}
    </>
  );
}
