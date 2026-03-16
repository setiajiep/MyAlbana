import React from 'react';

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({ className = '', ...props }) => {
    return (
        <div className={`input-group ${className}`} style={{ width: '100%', maxWidth: '300px' }}>
            <input
                type="text"
                className="form-input"
                placeholder="Cari data..."
                style={{ 
                    borderRadius: '12px',
                    background: 'var(--surface-hover)',
                    border: '1px solid transparent',
                    paddingLeft: '14px',
                    fontSize: '13px',
                    height: '38px',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
                {...props}
            />
        </div>
    );
};
