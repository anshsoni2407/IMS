import React from 'react';
import { Boxes } from 'lucide-react';

const LoadingScreen = () => (
    <main
        className="min-h-screen flex items-center justify-center overflow-hidden bg-gray-50 px-6 text-gray-900 dark:bg-dark-bg dark:text-white"
        role="status"
        aria-live="polite"
        aria-label="Loading InventoPro"
    >
        <div className="w-full max-w-sm text-center">
            <div className="relative mx-auto mb-7 flex h-24 w-24 items-center justify-center">
                <div className="absolute inset-0 rounded-[2rem] bg-primary-100/70 blur-xl dark:bg-primary-900/30" />
                <div className="absolute inset-1 rounded-[1.7rem] border-2 border-primary-100 dark:border-slate-700" />
                <div className="absolute inset-1 rounded-[1.7rem] border-2 border-transparent border-t-primary-600 animate-spin" />
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-600 to-blue-400 text-white shadow-lg shadow-primary-600/25">
                    <Boxes size={32} strokeWidth={1.8} />
                </div>
            </div>

            <p className="text-xl font-extrabold tracking-tight">Invento<span className="text-primary-600">Pro</span></p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Getting your workspace ready</p>
            <div className="mt-6 flex justify-center gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((dot) => (
                    <span
                        key={dot}
                        className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-bounce"
                        style={{ animationDelay: `${dot * 140}ms` }}
                    />
                ))}
            </div>
            <span className="sr-only">Loading</span>
        </div>
    </main>
);

export default LoadingScreen;
