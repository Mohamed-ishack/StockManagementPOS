import React from 'react';

interface FormFieldProps {
  label: string;
  error?: string;
  required?: boolean;
  helpText?: string;
  children: React.ReactNode;
  id?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  required,
  helpText,
  children,
  id,
}) => {
  return (
    <div className="flex flex-col space-y-1.5">
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="text-xs font-semibold text-slate-700 tracking-wide uppercase"
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      </div>

      {children}

      {error ? (
        <span className="text-xs text-rose-500 font-medium">{error}</span>
      ) : helpText ? (
        <span className="text-xs text-slate-400">{helpText}</span>
      ) : null}
    </div>
  );
};

export default FormField;
