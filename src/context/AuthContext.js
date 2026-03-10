import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadUser = async () => {
            try {
                console.log('AuthContext: Loading user from storage...');
                
                const storedUser = await AsyncStorage.getItem('@auth_user');
                
                if (storedUser) {
                    const userData = JSON.parse(storedUser);
                    console.log('AuthContext: Found stored user:', userData);
                    setUser(userData);
                } else {
                    console.log('AuthContext: No stored user found');
                }
            } catch (e) {
                console.error('AuthContext: Failed to load user', e);
                // Limpiar datos corruptos si existen
                await AsyncStorage.removeItem('@auth_user');
            } finally {
                console.log('AuthContext: Loading finished');
                setLoading(false);
            }
        };

        // Pequeño delay para asegurar que todo esté inicializado
        const timer = setTimeout(loadUser, 100);
        return () => clearTimeout(timer);
    }, []);

    const login = async (userData) => {
        // Mock login - in real app would validate credentials
        // userData should include role: 'customer' | 'seamstress'
        try {
            await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));
            setUser(userData);
        } catch (e) {
            console.error('Failed to login', e);
        }
    };

    const logout = async () => {
        try {
            await AsyncStorage.removeItem('@auth_user');
            setUser(null);
        } catch (e) {
            console.error('Failed to logout', e);
        }
    };

    const register = async (userData) => {
        // Mock register
        await login(userData);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, register }}>
            {children}
        </AuthContext.Provider>
    );
};
