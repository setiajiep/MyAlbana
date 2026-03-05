import React from 'react';

export const AnalyticsChart: React.FC = () => {
    return (
        <div style={{ height: '240px', display: 'flex', alignItems: 'flex-end', gap: '8px', paddingBottom: '20px' }}>
            {[40, 70, 45, 90, 65, 80, 50, 85, 60, 75, 55, 95].map((height, i) => (
                <div
                    key={i}
                    style={{
                        flex: 1,
                        height: `${height}%`,
                        background: i === 11 ? 'var(--primary)' : 'var(--primary-glow)',
                        borderRadius: '4px',
                        transition: 'height 1s ease-out'
                    }}
                />
            ))}
        </div>
    );
};
