import { useEffect, useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";

interface EventHeaderProps {
    className?: string;
    isMenuExpanded?: boolean;
    color?: 'green' | 'violet';
    offsetFromMenu?: number; // Décalage supplémentaire par rapport au menu (en px)
}

interface EventData {
    title: string;
    startDate?: string;
    endDate?: string;
}

export function EventHeader({ className = "", isMenuExpanded = false, color = 'green', offsetFromMenu = -40 }: EventHeaderProps) {
    const [eventData, setEventData] = useState<EventData | null>(null);

    useEffect(() => {
        const selectedEventId = sessionStorage.getItem('selectedEventId');
        
        if (selectedEventId) {
            fetch(`${API_BASE_URL}/events`)
                .then(res => res.json())
                .then(events => {
                    const selectedEvent = events.find((e: any) => e.id === parseInt(selectedEventId));
                    if (selectedEvent) {
                        setEventData({
                            title: selectedEvent.title,
                            startDate: selectedEvent.startDate,
                            endDate: selectedEvent.endDate
                        });
                    }
                })
                .catch(() => {
                    setEventData(null);
                });
        } else {
            setEventData(null);
        }
    }, []);

    if (!eventData) {
        return null;
    }

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    };

    const getDateText = () => {
        if (!eventData.startDate) return '';
        
        const start = new Date(eventData.startDate);
        const end = eventData.endDate ? new Date(eventData.endDate) : null;
        
        // Comparer les dates (jour uniquement)
        const sameDay = end && 
            start.getDate() === end.getDate() &&
            start.getMonth() === end.getMonth() &&
            start.getFullYear() === end.getFullYear();
        
        if (sameDay) {
            return `le ${formatDate(eventData.startDate)}`;
        } else if (end) {
            return `du ${formatDate(eventData.startDate)} au ${formatDate(eventData.endDate!)}`;
        } else {
            return `le ${formatDate(eventData.startDate)}`;
        }
    };

    return (
        <div className={`text-white px-6 py-4 font-semibold text-lg shadow-md ${className}`}
            style={{
                backgroundColor: color === 'violet' ? '#8A33A6' : '#58A84C',
                maxWidth: '33.33%',
                width: 'fit-content',
                minHeight: '60px',
                display: 'flex',
                alignItems: 'center',
                position: 'absolute',
                top: 0,
                left: isMenuExpanded ? '260px' : `${60 + offsetFromMenu}px`,
                zIndex: 2000,
                transition: 'left 0.3s ease',
                borderRadius: '0 0 8px 8px'
            }}>
            <div style={{ wordWrap: 'break-word', whiteSpace: 'normal' }}>
                {eventData.title}
                {eventData.startDate && (
                    <div style={{ fontSize: '0.875rem', fontWeight: 'normal', marginTop: '0.25rem', opacity: 0.95 }}>
                        {getDateText()}
                    </div>
                )}
            </div>
        </div>
    );
}
