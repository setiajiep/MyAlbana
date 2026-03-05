import React from 'react';
import { Search } from 'lucide-react';

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({ className = '', ...props }) => {
    return (
        <div className={`input-group ${className}`} style={{ width: '100%', maxWidth: '320px' }}>
            <Search size={18} className="input-icon" />
            <input
                type="text"
                className="form-input"
                placeholder="Search..."
                {...props}
            />
        </div>
    );
};
