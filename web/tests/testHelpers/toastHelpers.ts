import { vi } from "vitest";

/**
 * Helper pour tester les toasts dans les tests
 * Mock automatiquement les événements toast
 */
export function mockToast() {
  const toastSpy = vi.fn();
  const confirmSpy = vi.fn();

  // Mock window.dispatchEvent pour capturer les toasts
  const originalDispatchEvent = window.dispatchEvent;
  
  window.dispatchEvent = vi.fn((event: Event) => {
    if (event.type === "show-toast") {
      const customEvent = event as CustomEvent;
      toastSpy(customEvent.detail.message, customEvent.detail.type);
    } else if (event.type === "show-confirm") {
      const customEvent = event as CustomEvent;
      confirmSpy(customEvent.detail.message);
      // Auto-confirm par défaut dans les tests
      customEvent.detail.onConfirm();
    }
    return originalDispatchEvent.call(window, event);
  }) as typeof window.dispatchEvent;

  return {
    toastSpy,
    confirmSpy,
    cleanup: () => {
      window.dispatchEvent = originalDispatchEvent;
    },
  };
}

/**
 * Helper pour attendre qu'un toast soit affiché
 */
export async function waitForToast(message: string, type?: string) {
  return new Promise<void>((resolve) => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent.detail.message === message) {
        if (!type || customEvent.detail.type === type) {
          window.removeEventListener("show-toast", handler);
          resolve();
        }
      }
    };
    window.addEventListener("show-toast", handler);
    
    // Timeout pour éviter les blocages
    setTimeout(() => {
      window.removeEventListener("show-toast", handler);
      resolve();
    }, 5000);
  });
}
