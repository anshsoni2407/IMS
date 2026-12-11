import React, { createContext, useState, useEffect, useContext } from 'react';
import { jwtDecode } from "jwt-decode";
import API from '../services/api';
import LoadingScreen from '../components/LoadingScreen';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const initializeAuth = async () => {
            let storedUser;
            try {
                storedUser = JSON.parse(localStorage.getItem('user'));
            } catch {
                localStorage.removeItem('user');
            }

            if (storedUser?.token) {
                const decoded = jwtDecode(storedUser.token);
                if (!decoded.exp || decoded.exp * 1000 < Date.now()) {
                    localStorage.removeItem('user');
                } else {
                    try {
                        const config = { headers: { Authorization: `Bearer ${storedUser.token}` } };
                        const { data } = await API.get('/auth/profile', config);
                        const updatedUser = { ...storedUser, ...data };
                        localStorage.setItem('user', JSON.stringify(updatedUser));
                        if (isMounted) setUser(updatedUser);
                    } catch {
                        localStorage.removeItem('user');
                    }
                }
            }

            if (isMounted) setLoading(false);
        };

        initializeAuth().catch(() => {
            try {
                localStorage.removeItem('user');
            } catch {
                // Storage can be unavailable in restricted browser contexts.
            }
            if (isMounted) setLoading(false);
        });

        return () => { isMounted = false; };
    }, []);

    const login = (userData) => {
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('user');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {loading ? <LoadingScreen /> : children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
