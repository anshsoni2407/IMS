import React from 'react';
import { Loader2 } from 'lucide-react';

const DataLoading = ({ message = 'Loading data...' }) => (
    <div className="flex min-h-48 items-center justify-center p-6" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-3 text-center">
            <Loader2 className="animate-spin text-primary-600 dark:text-primary-400" size={30} aria-hidden="true" />
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{message}</p>
        </div>
    </div>
);

export default DataLoading;
