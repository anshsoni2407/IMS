import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, Package, Sparkles } from 'lucide-react';
import Sidebar from './Sidebar';
import AppFooter from './AppFooter';

const Layout = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <div className="flex h-[100dvh] min-h-0 min-w-0 overflow-hidden bg-gray-50 transition-colors duration-300 dark:bg-dark-bg">
            <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <header className="z-30 flex min-h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white/95 px-3 shadow-sm backdrop-blur sm:px-5 dark:border-gray-700 dark:bg-dark-card/95">
                    <div className="flex min-w-0 items-center">
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(true)}
                        className="mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100 md:hidden dark:text-gray-200 dark:hover:bg-gray-700"
                        aria-label="Open navigation menu"
                    >
                        <Menu size={22} />
                    </button>
                    <span className="mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-emerald-500 text-white shadow-md shadow-primary-600/20"><Package size={19} /></span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-gray-900 dark:text-white sm:text-base">InventoPro</p>
                        <p className="hidden text-xs text-gray-500 dark:text-gray-400 sm:block">Inventory workspace</p>
                    </div>
                    </div>
                    <div className="ml-2 flex shrink-0 items-center gap-1.5 rounded-full bg-primary-50 px-2.5 py-1.5 text-xs font-medium text-primary-700 sm:gap-2 sm:px-3 dark:bg-primary-900/30 dark:text-primary-300">
                        <Sparkles size={14} />
                        <span>Stay in control</span>
                    </div>
                </header>
                <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-5 lg:p-7">
                    <Outlet />
                </main>
                <AppFooter />
            </div>
        </div>
    );
};

export default Layout;
