import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    Package,
    ShoppingCart,
    TrendingUp,
    Users,
    FileText,
    MessageSquare,
    LogOut,
    Moon,
    Sun,
    X
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const Sidebar = ({ mobileOpen, onClose }) => {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();

    const isActive = (path) => location.pathname === path ? 'bg-primary-500 text-white shadow-lg' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-card';

    const NavItem = ({ to, icon: Icon, label }) => (
        <Link to={to} onClick={onClose} className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 mb-1 ${isActive(to)}`}>
            <Icon size={20} />
            <span className="font-medium">{label}</span>
        </Link>
    );

    const Panel = ({ mobile = false }) => (
        <div className="flex h-full min-h-0 w-full flex-col bg-white transition-colors duration-300 dark:bg-dark-card">
            <div className="flex items-start justify-between border-b border-gray-200 p-5 dark:border-gray-700 md:p-6">
                <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">
                    IMS Pro
                </h1>
                <p className="text-xs text-gray-500 mt-1 dark:text-gray-400">Inventory Management System</p>
                </div>
                {mobile && <button onClick={onClose} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700" aria-label="Close navigation menu"><X size={22} /></button>}
            </div>

            <nav className="min-h-0 flex-1 overflow-y-auto py-4 px-3">
                {(['admin', 'inventory_manager', 'inventory_managerr', 'sales', 'sales team', 'staff'].includes(user?.role)) && (
                    <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
                )}

                {(['admin', 'inventory_manager', 'inventory_managerr', 'sales', 'sales team', 'staff'].includes(user?.role)) && (
                    <NavItem to="/products" icon={Package} label="Products" />
                )}

                {(['admin', 'inventory_manager', 'inventory_managerr'].includes(user?.role)) && (
                    <NavItem to="/purchases" icon={ShoppingCart} label="Purchase Orders" />
                )}

                {(['admin', 'inventory_manager', 'inventory_managerr', 'sales', 'sales team', 'staff'].includes(user?.role)) && (
                    <NavItem to="/sales" icon={TrendingUp} label="Sales Orders" />
                )}

                {(['admin', 'inventory_manager', 'inventory_managerr'].includes(user?.role)) && (
                    <NavItem to="/suppliers" icon={Users} label="Suppliers" />
                )}

                {user?.role === 'admin' && (
                    <NavItem to="/users" icon={Users} label="User Management" />
                )}

                <NavItem to="/reports" icon={FileText} label="Reports" />
                <NavItem to="/chat" icon={MessageSquare} label="AI Assistant" />
            </nav>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
                <button
                    onClick={() => { toggleTheme(); if (mobile) onClose(); }}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                    {theme === 'dark' ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-gray-600" />}
                    <span className="text-sm font-medium dark:text-gray-200">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                </button>

                <button
                    onClick={() => { onClose(); logout(); }}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                    <LogOut size={18} />
                    <span className="font-medium">Logout</span>
                </button>
            </div>
        </div>
    );

    return (
        <>
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 self-start border-r border-gray-200 dark:border-gray-700 md:block md:h-[100dvh]">
                <Panel />
            </aside>
            {mobileOpen && (
                <div className="fixed inset-0 z-50 md:hidden">
                    <button className="absolute inset-0 h-full w-full bg-slate-950/40" onClick={onClose} aria-label="Close navigation menu" />
                    <aside className="relative z-10 h-full w-[min(18rem,85vw)] max-w-full shadow-2xl">
                        <Panel mobile />
                    </aside>
                </div>
            )}
        </>
    );
};

export default Sidebar;
