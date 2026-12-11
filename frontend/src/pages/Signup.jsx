import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import { motion } from 'framer-motion';
import { User, Lock, Mail, ArrowRight, ArrowLeft } from 'lucide-react';
import InteractiveBlobs from '../components/InteractiveBlobs';

import CustomCursor from '../components/CustomCursor';
import AppFooter from '../components/AppFooter';

const Signup = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const { data } = await API.post('/auth/register', { name, email, password });
            login(data);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Signup failed');
        }
    };

    return (
        <div className="flex min-h-[100svh] w-full flex-col overflow-x-hidden overflow-y-auto bg-white transition-all duration-700 dark:bg-dark-bg">
            <CustomCursor />
            <div className="relative flex flex-1 flex-col lg:flex-row">

            {/* Floating Back Button */}
            <Link
                to="/"
                className="absolute left-4 top-4 z-50 flex items-center space-x-2 rounded-full border border-gray-200 bg-white/80 px-3 py-2 text-gray-600 shadow-sm backdrop-blur-md transition-all duration-300 hover:text-primary-600 dark:border-slate-800 dark:bg-black/60 dark:text-slate-300 dark:hover:text-white sm:left-6 sm:top-6 sm:px-4 lg:left-8 lg:top-8"
            >
                <ArrowLeft size={18} />
                <span className="text-sm font-bold">Back</span>
            </Link>

            {/* Left Side: Interactive Blobs Mascot */}
            <div className="relative hidden flex-col items-center justify-center border-r border-gray-100 bg-white p-12 dark:border-gray-800 dark:bg-dark-card lg:flex lg:w-1/2">
                <div
                    className="absolute top-12 left-12 flex items-center space-x-2 opacity-0 pointer-events-none"
                >
                    <div className="bg-primary-600 p-2 rounded-lg">
                        <User className="text-white" size={24} />
                    </div>
                    <span className="text-xl font-bold text-gray-900 dark:text-white">InventoPro</span>
                </div>

                <InteractiveBlobs />

                <div
                    className="mt-auto text-center max-w-sm"
                >
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Join our community</h3>
                    <p className="text-gray-500 dark:text-gray-400">Streamline your inventory and boost your sales with our smart management system.</p>
                </div>
            </div>

            {/* Right Side: Signup Form */}
            <div className="relative flex min-h-[calc(100svh-4rem)] min-w-0 w-full flex-1 flex-col items-center justify-start bg-gray-50 px-5 pb-10 pt-24 dark:bg-dark-bg sm:px-8 sm:pt-28 lg:min-h-[100svh] lg:justify-center lg:px-16 lg:py-16">
                {/* Mobile Logo */}
                <div className="absolute right-4 top-4 flex items-center space-x-2 sm:right-6 sm:top-6 lg:hidden">
                    <div className="bg-primary-600 p-2 rounded-lg">
                        <User className="text-white" size={20} />
                    </div>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">InventoPro</span>
                </div>

                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="w-full min-w-0 max-w-md"
                >
                    <div className="mb-7 text-center lg:mb-10 lg:text-left">
                        <h2 className="text-3xl font-extrabold bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent sm:text-4xl">
                            Get Started
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">Create your account to join the team</p>
                    </div>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-xl text-sm mb-6 text-center shadow-sm"
                        >
                            {error}
                        </motion.div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                placeholder="Full Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all dark:text-white shadow-sm"
                                required
                            />
                        </div>

                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="email"
                                placeholder="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all dark:text-white shadow-sm"
                                required
                            />
                        </div>

                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all dark:text-white shadow-sm"
                                required
                                minLength={8}
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center space-x-2 shadow-lg shadow-primary-500/20 mt-6"
                        >
                            <span>Sign Up Now</span>
                            <ArrowRight size={20} />
                        </button>
                    </form>

                    <div className="mt-8 text-center text-sm">
                        <p className="text-gray-500 dark:text-gray-400">
                            Already have an account?{' '}
                            <Link to="/login" className="text-primary-600 hover:text-primary-700 font-bold ml-1">
                                Sign In
                            </Link>
                        </p>
                    </div>
                </motion.div>

            </div>
            </div>
            <AppFooter />
        </div>
    );
};

export default Signup;
