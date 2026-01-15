import React from 'react';
import { useNavigate, useSearchParams } from 'react-router';

interface EquipmentButtonProps {
    icon?: React.ReactNode;
    label?: string;
    size?: number;
}

export const EquipmentButton: React.FC<EquipmentButtonProps> = ({
    icon,
    label = 'Sécuriser',
    size = 200,
}) => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const handleClick = () => {
        const params = new URLSearchParams(searchParams);
        params.set('modal', 'equipment');
        navigate(`/map?${params}`);
    };

    return (
        <div
            onClick={handleClick}
            style={{
                position: 'relative',
                width: size,
                height: size,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            {/* Label en haut */}
            {label && (
                <div
                    style={{
                        position: 'absolute',
                        top: '15%',
                        color: 'white',
                        fontSize: size * 0.08,
                        fontWeight: 500,
                        zIndex: 2,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                    }}
                >
                    <span style={{ fontSize: size * 0.06 }}>✦</span>
                    {label}
                </div>
            )}

            {/* Cercle violet */}
            <div
                style={{
                    width: size,
                    height: size,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 32px rgba(168, 85, 247, 0.4)',
                    transition: 'all 0.3s ease',
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 12px 40px rgba(168, 85, 247, 0.6)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.boxShadow = '0 8px 32px rgba(168, 85, 247, 0.4)';
                }}
            >
                {/* Icône par défaut (bouclier) */}
                {icon || (
                    <svg
                        width={size * 0.5}
                        height={size * 0.5}
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            d="M12 2L4 5V11.09C4 16.14 7.41 20.85 12 22C16.59 20.85 20 16.14 20 11.09V5L12 2Z"
                            fill="white"
                        />
                    </svg>
                )}
            </div>
        </div>
    );
};

export default EquipmentButton;
