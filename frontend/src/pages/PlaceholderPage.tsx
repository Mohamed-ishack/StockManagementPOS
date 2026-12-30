import React from 'react';
import { EmptyState } from '../components/common/EmptyState';

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ title, description }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{description}</p>
      </div>

      <EmptyState
        title={`${title} Module Initialized`}
        description="The backend REST APIs and schema are fully implemented. Frontend interface components for this module will be added in upcoming phases."
      />
    </div>
  );
};
