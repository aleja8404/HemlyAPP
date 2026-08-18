import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SupabaseAuthService } from '../services/supabaseClient';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const syncProfileStorage = async (userData) => {
        if (!userData) return;
        try {
            const profileData = {
                id: userData.id,
                name: userData.name || `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || userData.email?.split('@')[0] || 'Usuario',
                email: userData.email,
                phone: userData.phone || '+57 300 123 4567',
                specialties: ['Moda Femenina', 'Trajes', 'Alteraciones'],
                experience: '5 años',
                rating: 4.8,
                bio: 'Especialista en vestidos de fiesta, alta costura y arreglos a medida.',
                avatar: userData.photoUrl || null,
                address: userData.address || 'Bogotá',
                updatedAt: new Date().toISOString()
            };
            await AsyncStorage.setItem('@hemly_seamstress_profile', JSON.stringify(profileData));
        } catch (e) {
            console.warn('Error syncing profile storage:', e);
        }
    };

    useEffect(() => {
        const loadUser = async () => {
            try {
                const storedUser = await AsyncStorage.getItem('@auth_user');
                if (storedUser) {
                    const userData = JSON.parse(storedUser);
                    setUser(userData);
                }
            } catch (e) {
                console.error('AuthContext: Failed to load user', e);
                await AsyncStorage.removeItem('@auth_user');
            } finally {
                setLoading(false);
            }
        };

        const timer = setTimeout(loadUser, 100);
        return () => clearTimeout(timer);
    }, []);

    const login = async (userData) => {
        try {
            const res = await SupabaseAuthService.loginUser({
                email: userData.email,
                password: userData.password,
                role: userData.role,
            });
            const activeUser = res?.user || userData;
            await AsyncStorage.setItem('@auth_user', JSON.stringify(activeUser));
            await syncProfileStorage(activeUser);
            setUser(activeUser);
            return activeUser;
        } catch (e) {
            console.error('Failed to login', e);
            await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));
            await syncProfileStorage(userData);
            setUser(userData);
        }
    };

    const logout = async () => {
        try {
            await AsyncStorage.removeItem('@auth_user');
            await AsyncStorage.removeItem('@hemly_seamstress_profile');
            setUser(null);
        } catch (e) {
            console.error('Failed to logout', e);
        }
    };

    const register = async (userData, autoSetUser = true) => {
        try {
            const res = await SupabaseAuthService.registerUser({
                email: userData.email,
                password: userData.password,
                firstName: userData.firstName,
                lastName: userData.lastName,
                phone: userData.phone,
                role: userData.role,
                additionalData: userData,
            });
            const activeUser = res?.user || userData;
            await AsyncStorage.setItem('@auth_user', JSON.stringify(activeUser));
            await syncProfileStorage(activeUser);
            if (autoSetUser) {
                setUser(activeUser);
            }
            return activeUser;
        } catch (e) {
            console.error('Failed to register in Supabase', e);
            await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));
            await syncProfileStorage(userData);
            if (autoSetUser) {
                setUser(userData);
            }
            return userData;
        }
    };

    const completeAuth = async (userData) => {
        if (!userData) return;
        try {
            await AsyncStorage.setItem('@auth_user', JSON.stringify(userData));
            await syncProfileStorage(userData);
            setUser(userData);
        } catch (e) {
            console.error('Failed in completeAuth:', e);
            setUser(userData);
        }
    };

    const loginWithGoogle = async (googleData, role = 'seamstress', autoSetUser = true) => {
        try {
            const actualRole = googleData?.role || role;
            const res = await SupabaseAuthService.signInWithGoogle(googleData, actualRole);
            const activeUser = res?.user || googleData;
            await AsyncStorage.setItem('@auth_user', JSON.stringify(activeUser));
            await syncProfileStorage(activeUser);
            if (autoSetUser) {
                setUser(activeUser);
            }
            return activeUser;
        } catch (e) {
            console.error('Failed to login with Google', e);
            throw e;
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, register, loginWithGoogle, completeAuth }}>
            {children}
        </AuthContext.Provider>
    );
};
