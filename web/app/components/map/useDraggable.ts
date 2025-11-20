import { useRef, useEffect } from "react";

export function useDraggable(isOpen: boolean) {
    const modalRef = useRef<HTMLDivElement>(null);
    const isDraggingRef = useRef(false);
    const offsetRef = useRef({ x: 0, y: 0 });

    useEffect(() => {
        if (!isOpen || !modalRef.current) return;

        const modal = modalRef.current;

        // Préserver la position initiale définie dans le style inline
        if (!modal.style.left || modal.style.left === '50%') {
            // Position par défaut centrée déjà définie
        }

        const handleMouseDown = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            // Vérifier si on clique sur la barre de titre ou un de ses enfants
            if (!target.classList.contains('modal-header') && !target.closest('.modal-header')) {
                return;
            }

            isDraggingRef.current = true;
            const rect = modal.getBoundingClientRect();
            offsetRef.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
            e.preventDefault();
        }; const handleMouseMove = (e: MouseEvent) => {
            if (!isDraggingRef.current) return;

            const x = e.clientX - offsetRef.current.x;
            const y = e.clientY - offsetRef.current.y;

            const maxX = window.innerWidth - modal.offsetWidth;
            const maxY = window.innerHeight - modal.offsetHeight;

            modal.style.left = `${Math.max(0, Math.min(x, maxX))}px`;
            modal.style.top = `${Math.max(0, Math.min(y, maxY))}px`;
            modal.style.transform = 'none';
        };

        const handleMouseUp = () => {
            isDraggingRef.current = false;
        };

        document.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isOpen]);

    return modalRef;
}
