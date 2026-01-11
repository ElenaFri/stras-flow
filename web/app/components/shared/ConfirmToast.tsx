import { useEffect, useState } from "react";

interface ConfirmToastProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmToast({ message, onConfirm, onCancel }: ConfirmToastProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const handleConfirm = () => {
    setIsVisible(false);
    setTimeout(onConfirm, 200);
  };

  const handleCancel = () => {
    setIsVisible(false);
    setTimeout(onCancel, 200);
  };

  return (
    <div
      className={`fixed bottom-6 right-6 bg-orange-600 text-white px-6 py-4 rounded-lg shadow-2xl max-w-md z-[99999] transition-all duration-300 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
      role="alertdialog"
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl font-bold">⚠</span>
        <div className="flex-1">
          <p className="text-sm font-medium mb-4">{message}</p>
          <div className="flex gap-2 justify-end">
            <button
              onClick={handleCancel}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded font-medium text-sm transition"
            >
              Annuler
            </button>
            <button
              onClick={handleConfirm}
              className="px-4 py-2 bg-white text-orange-600 hover:bg-gray-100 rounded font-medium text-sm transition"
            >
              Confirmer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
