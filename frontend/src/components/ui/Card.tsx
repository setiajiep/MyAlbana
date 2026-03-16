import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
    title?: string;
    subtitle?: string;
    headerAction?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
    children,
    className = '',
    onClick,
    title,
    subtitle,
    headerAction
}) => {
    return (
        <div
            className={`card ${className || ''}${onClick ? ' cursor-pointer' : ''}`}
            onClick={onClick}
        >
            {(title || subtitle || headerAction) && (
                <div className="card-header">
                    <div>
                        {title && <h3 className="card-title">{title}</h3>}
                        {subtitle && <p className="text-secondary" style={{ fontSize: '13px', marginTop: '2px' }}>{subtitle}</p>}
                    </div>
                    {headerAction && <div>{headerAction}</div>}
                </div>
            )}
            <div className="card-body">
                {children}
            </div>
        </div>
    );
};
