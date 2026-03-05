import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helper?: string;
    required?: boolean;
}

export function Input({ label, error, helper, required, className = '', id, ...props }: InputProps) {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
        <div className="form-group">
            {label && (
                <label htmlFor={inputId} className={`form-label ${required ? 'form-required' : ''}`}>
                    {label}
                </label>
            )}
            <input
                id={inputId}
                className={`form-input ${error ? 'error' : ''} ${className}`}
                {...props}
            />
            {error && <span className="form-error">{error}</span>}
            {helper && !error && <span className="form-helper">{helper}</span>}
        </div>
    );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    helper?: string;
    required?: boolean;
    options: { value: string | number; label: string }[];
    placeholder?: string;
}

export function Select({ label, error, helper, required, options, placeholder, className = '', id, ...props }: SelectProps) {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
        <div className="form-group">
            {label && (
                <label htmlFor={inputId} className={`form-label ${required ? 'form-required' : ''}`}>
                    {label}
                </label>
            )}
            <select id={inputId} className={`form-input ${error ? 'error' : ''} ${className}`} {...props}>
                {placeholder && <option value="">{placeholder}</option>}
                {options.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
            </select>
            {error && <span className="form-error">{error}</span>}
            {helper && !error && <span className="form-helper">{helper}</span>}
        </div>
    );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    helper?: string;
    required?: boolean;
}

export function Textarea({ label, error, helper, required, className = '', id, ...props }: TextareaProps) {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
        <div className="form-group">
            {label && (
                <label htmlFor={inputId} className={`form-label ${required ? 'form-required' : ''}`}>
                    {label}
                </label>
            )}
            <textarea id={inputId} className={`form-input ${error ? 'error' : ''} ${className}`} rows={3} {...props} />
            {error && <span className="form-error">{error}</span>}
            {helper && !error && <span className="form-helper">{helper}</span>}
        </div>
    );
}
