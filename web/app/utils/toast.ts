import type { ToastType } from "~/components/shared/Toast";

// Event personnalisé pour le système de toast
export interface ToastEvent {
  message: string;
  type: ToastType;
}

// Event pour les confirmations
export interface ConfirmEvent {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function showToast(message: string, type: ToastType = "info") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<ToastEvent>("show-toast", {
        detail: { message, type },
      })
    );
  }
}

export function showConfirm(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<ConfirmEvent>("show-confirm", {
          detail: {
            message,
            onConfirm: () => resolve(true),
            onCancel: () => resolve(false),
          },
        })
      );
    } else {
      resolve(false);
    }
  });
}

// Helpers pour les différents types
export const toast = {
  success: (message: string) => showToast(message, "success"),
  error: (message: string) => showToast(message, "error"),
  warning: (message: string) => showToast(message, "warning"),
  info: (message: string) => showToast(message, "info"),
  confirm: (message: string) => showConfirm(message),
};
