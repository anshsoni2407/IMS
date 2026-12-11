import React from 'react';
import { Package } from 'lucide-react';

const AppFooter = ({ dark = false }) => (
    <footer className={`border-t px-4 py-4 sm:px-6 ${dark ? 'border-white/10 bg-slate-950/80 text-slate-300' : 'border-gray-200 bg-white/90 text-gray-500 dark:border-gray-700 dark:bg-dark-card dark:text-gray-400'}`}>
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
            <div className={`flex items-center gap-2 text-sm font-semibold ${dark ? 'text-white' : 'text-gray-700 dark:text-gray-200'}`}>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600 text-white"><Package size={15} /></span>
                <span>InventoPro</span>
            </div>
            <p className="text-center text-xs sm:text-right">All rights reserved by AnshSoni © 2026</p>
        </div>
    </footer>
);

export default AppFooter;
