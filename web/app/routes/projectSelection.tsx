import { useEffect, useState } from "react";
import { useLoaderData, useNavigate, redirect, useSearchParams, Outlet, useFetcher } from "react-router";
import { LogOut, UserPlus, Plus, Pencil, Trash2 } from "lucide-react";
import { API_BASE_URL } from "~/components/map/constants";
import { DeadlinesPanel } from "~/components/map/DeadlinesPanel";
import { UserListItem } from "~/components/staff/UserListItem";
import { AddUserModal } from "~/components/staff/AddUserModal";

interface Event {
    id: number;
    title: string;
    description: string;
    startDate: string;
    endDate: string;
}

export interface User {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    address?: string;
    teams?: Array<{ id: number; number: number; name: string }>;
}

export function meta() {
    return [
        { title: "Sélection de l'Événement - Stras' Flow" },
        { name: "description", content: "Sélectionnez un événement" },
    ];
}

export async function loader() {
    const [eventsRes, usersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/events`),
        fetch(`${API_BASE_URL}/users`)
    ]);
    
    const events = eventsRes.ok ? await eventsRes.json() : [];
    const users: User[] = usersRes.ok ? await usersRes.json() : [];
    
    // Trier les utilisateurs par ordre alphabétique
    users.sort((a, b) => {
        const lastNameCompare = a.lastName.localeCompare(b.lastName);
        if (lastNameCompare !== 0) return lastNameCompare;
        return a.firstName.localeCompare(b.firstName);
    });
    
    return { events, users };
}

export async function clientLoader({ serverLoader }: { serverLoader: () => Promise<any> }) {
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }
    return serverLoader();
}

export default function ProjectSelection({ loaderData }: any) {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const ld = loaderData || useLoaderData?.();
    const events = (ld && (ld as any).events) ? (ld as any).events : [];
    const users = (ld && (ld as any).users) ? (ld as any).users : [];
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
    const [editingUserId, setEditingUserId] = useState<number | null>(null);
    const [showAddUserModal, setShowAddUserModal] = useState(false);
    const [hoveredPanel, setHoveredPanel] = useState<'events' | 'users'>('events');

    useEffect(() => {
        const eventId = searchParams.get('eventId');
        if (eventId) {
            const event = events.find((e: Event) => e.id.toString() === eventId);
            if (event) {
                setSelectedEvent(event);
                localStorage.setItem('selectedEventId', eventId);
            }
        } else {
            const savedEventId = localStorage.getItem('selectedEventId');
            if (savedEventId) {
                const event = events.find((e: Event) => e.id.toString() === savedEventId);
                if (event) setSelectedEvent(event);
            }
        }
    }, [events, searchParams]);

    const handleEventChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const eventId = e.target.value;
        if (eventId) {
            const event = events.find((ev: Event) => ev.id.toString() === eventId);
            if (event) {
                setSelectedEvent(event);
                localStorage.setItem('selectedEventId', eventId);
            }
        } else {
            setSelectedEvent(null);
            localStorage.removeItem('selectedEventId');
        }
    };

    const handleSelectEvent = () => {
        if (selectedEvent) navigate(`/map?eventId=${selectedEvent.id}`);
    };

    const handleAddEvent = () => {
        navigate('/projectSelection/events/new?step=1');
    };

    const handleEditEvent = () => {
        if (!selectedEvent) {
            alert('Veuillez d\'abord sélectionner un événement à modifier');
            return;
        }
        navigate(`/projectSelection/events/${selectedEvent.id}/edit`);
    };

    const handleDeleteEvent = async () => {
        if (!selectedEvent) {
            alert('Veuillez d\'abord sélectionner un événement à supprimer');
            return;
        }

        if (!confirm(`Supprimer l'événement "${selectedEvent.title}" ?`)) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/events/${selectedEvent.id}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                throw new Error('Erreur lors de la suppression');
            }

            // Recharger les événements
            window.location.reload();
        } catch (error) {
            console.error('Erreur:', error);
            alert('Erreur lors de la suppression de l\'événement');
        }
    };

    const handleLogout = () => {
        sessionStorage.removeItem('authenticated');
        localStorage.removeItem('selectedEventId');
        navigate("/");
    };

    const handleUpdateUser = async (userId: number, updates: Partial<User>) => {
        try {
            const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            });
            
            if (response.ok) {
                window.location.reload();
            }
        } catch (error) {
            console.error('Erreur lors de la mise à jour:', error);
        }
    };

    const handleDeleteUser = async (userId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                window.location.reload();
            }
        } catch (error) {
            console.error('Erreur lors de la suppression:', error);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            background: '#58A84C',
            padding: '40px',
            gap: '40px',
            position: 'relative'
        }}>
            {/* Bouton de déconnexion en haut à droite */}
            <button
                onClick={handleLogout}
                style={{
                    position: 'fixed',
                    top: '20px',
                    right: '20px',
                    padding: '8px 12px',
                    background: '#D8B51E',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: '#000',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                    zIndex: 1000
                }}
                title="Déconnexion"
            >
                <LogOut size={16} />
                Déconnexion
            </button>
            {/* Panneau gauche : Sélection d'événement */}
            <div 
                onMouseEnter={() => setHoveredPanel('events')}
                style={{
                    background: 'white',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    maxHeight: 'calc(100vh - 80px)',
                    display: 'flex',
                    flexDirection: 'column',
                    width: '400px',
                    flex: '0 0 400px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                    opacity: hoveredPanel === 'events' ? 1 : 0.5,
                    transition: 'opacity 0.3s ease'
                }}>
                {/* Header rose */}
                <div style={{
                    backgroundColor: '#C997EA',
                    padding: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <h2 style={{ margin: 0, color: '#000', fontSize: '1.25rem', fontWeight: '600' }}>
                        Événements
                    </h2>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            onClick={handleEditEvent}
                            disabled={!selectedEvent}
                            style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                border: 'none',
                                backgroundColor: selectedEvent ? '#58A84C' : '#ccc',
                                cursor: selectedEvent ? 'pointer' : 'not-allowed',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#000',
                                opacity: selectedEvent ? 1 : 0.6
                            }}
                            title="Modifier l'événement sélectionné"
                        >
                            <Pencil size={18} />
                        </button>
                        <button
                            onClick={handleDeleteEvent}
                            disabled={!selectedEvent}
                            style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                border: 'none',
                                backgroundColor: selectedEvent ? '#E74C3C' : '#ccc',
                                cursor: selectedEvent ? 'pointer' : 'not-allowed',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#000',
                                opacity: selectedEvent ? 1 : 0.6
                            }}
                            title="Supprimer l'événement sélectionné"
                        >
                            <Trash2 size={18} />
                        </button>
                        <button
                            onClick={handleAddEvent}
                            style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                border: 'none',
                                backgroundColor: '#D8B51E',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#000'
                            }}
                            title="Ajouter un événement"
                        >
                            <Plus size={18} />
                        </button>
                    </div>
                </div>

                {/* Contenu scrollable */}
                <div style={{
                    overflowY: 'auto',
                    flex: 1,
                    padding: '1rem'
                }}>
                    <p style={{ fontSize: '14px', color: '#666', margin: '0 0 16px 0' }}>
                        Sur quel événement allez-vous travailler ?
                    </p>

                    <EventSelector
                        events={events}
                        selectedEvent={selectedEvent}
                        onChange={handleEventChange}
                    />

                    <EventDescription description={selectedEvent?.description || ""} />

                    <button
                        onClick={handleSelectEvent}
                        disabled={!selectedEvent}
                        style={{
                            width: '100%',
                            padding: '10px',
                            background: selectedEvent ? '#8A33A6' : '#ccc',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: selectedEvent ? 'pointer' : 'not-allowed',
                            marginBottom: '16px'
                        }}
                    >
                        Accéder à l'événement
                    </button>

                    <DeadlinesPanel events={events} />
                </div>
            </div>

            {/* Panneau droite : Liste des agents */}
            <div 
                onMouseEnter={() => setHoveredPanel('users')}
                style={{
                    background: 'white',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    maxHeight: 'calc(100vh - 80px)',
                    display: 'flex',
                    flexDirection: 'column',
                    width: '400px',
                    flex: '0 0 400px',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                    opacity: hoveredPanel === 'users' ? 1 : 0.5,
                    transition: 'opacity 0.3s ease'
                }}>
                {/* Header violet */}
                <div style={{
                    backgroundColor: '#C997EA',
                    padding: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <h2 style={{ margin: 0, color: '#000', fontSize: '1.25rem', fontWeight: '600' }}>
                        Employés
                    </h2>
                    <button
                        onClick={() => setShowAddUserModal(true)}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            border: 'none',
                            backgroundColor: '#D8B51E',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#000'
                        }}
                        title="Ajouter un employé"
                    >
                        <UserPlus size={18} />
                    </button>
                </div>
                
                {/* Liste scrollable */}
                <div style={{
                    overflowY: 'auto',
                    flex: 1
                }}>
                    {users.map((user: User) => (
                        <UserListItem
                            key={user.id}
                            user={user}
                            isSelected={selectedUserId === user.id}
                            isEditing={editingUserId === user.id}
                            onSelect={() => setSelectedUserId(selectedUserId === user.id ? null : user.id)}
                            onStartEdit={() => {
                                setEditingUserId(user.id);
                                setSelectedUserId(user.id);
                            }}
                            onCancelEdit={() => setEditingUserId(null)}
                            onSave={(updates) => handleUpdateUser(user.id, updates)}
                            onDelete={() => handleDeleteUser(user.id)}
                        />
                    ))}
                    {users.length === 0 && (
                        <div style={{
                            padding: '2rem',
                            textAlign: 'center',
                            color: '#666'
                        }}>
                            Aucun employé dans la base de données
                        </div>
                    )}
                </div>
            </div>

            {/* Modal d'ajout d'utilisateur */}
            {showAddUserModal && (
                <AddUserModal
                    onClose={() => setShowAddUserModal(false)}
                    onSuccess={() => {
                        setShowAddUserModal(false);
                        window.location.reload();
                    }}
                />
            )}
            
            {/* Outlet pour afficher les routes imbriquées (ex: /events/new) */}
            <Outlet />
        </div>
    );
}

function Header({ onLogout }: { onLogout: () => void }) {
    return null; // Intégré dans le composant principal
}

function EventSelector({ 
    events, 
    selectedEvent, 
    onChange
}: { 
    events: Event[]; 
    selectedEvent: Event | null;
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}) {
    return (
        <div style={{ marginBottom: '16px' }}>
            <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: '#333',
                marginBottom: '6px'
            }}>Événement</label>
            <select
                value={selectedEvent?.id || ''}
                onChange={onChange}
                style={{
                    width: '100%',
                    padding: '6px 10px',
                    fontSize: '13px',
                    border: '1px solid #ddd',
                    borderRadius: '6px',
                    color: '#000',
                    backgroundColor: 'white'
                }}
            >
                <option value="">Sélectionner</option>
                {events.map((event: Event) => (
                    <option key={event.id} value={event.id}>
                        {event.title}
                    </option>
                ))}
            </select>
        </div>
    );
}

function EventDescription({ description }: { description: string }) {
    if (!description) return null;
    
    return (
        <div style={{ marginBottom: '16px' }}>
            <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: '#333',
                marginBottom: '6px'
            }}>Description</label>
            <p style={{
                margin: 0,
                padding: '8px',
                fontSize: '13px',
                color: '#666',
                background: '#f9f9f9',
                borderRadius: '6px',
                lineHeight: '1.5'
            }}>
                {description}
            </p>
        </div>
    );
}
