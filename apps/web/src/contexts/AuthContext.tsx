'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { apiClient } from '@/lib/api/client';

export interface User {
    id: number;
    username: string;
    email: string;
}

export interface Profile {
    id: number;
    user_id: number;
    name: string;
    db_type: 'postgresql' | 'sqlserver' | 'mysql';
    host: string;
    port: number;
    database_name: string;
    username: string;
    password: string;
    schema_name: string | null;
    is_default: number;
    created_at: string;
    updated_at: string;
}

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    profiles: Profile[];
    activeProfile: Profile | null;
    login: (email: string, password: string) => Promise<void>;
    register: (username: string, email: string, password: string) => Promise<void>;
    logout: () => void;
    loadProfiles: () => Promise<void>;
    setActiveProfile: (profile: Profile) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'quartz_auth_token';
const ACTIVE_PROFILE_KEY = 'quartz_active_profile';

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [activeProfile, setActiveProfileState] = useState<Profile | null>(null);

    // Configure axios interceptor for auth token
    useEffect(() => {
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) {
            apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }

        // Response interceptor for 401 errors
        const interceptor = apiClient.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401) {
                    // Clear auth state on unauthorized
                    localStorage.removeItem(TOKEN_KEY);
                    delete apiClient.defaults.headers.common['Authorization'];
                    setUser(null);
                    setProfiles([]);
                }
                return Promise.reject(error);
            }
        );

        return () => {
            apiClient.interceptors.response.eject(interceptor);
        };
    }, []);

    // Load user on mount
    useEffect(() => {
        const loadUser = async () => {
            const token = localStorage.getItem(TOKEN_KEY);
            if (!token) {
                setIsLoading(false);
                return;
            }

            try {
                apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                const response = await apiClient.get('/api/auth/me');
                if (response.data.success) {
                    setUser(response.data.data.user);
                }
            } catch {
                // Token invalid, clear it
                localStorage.removeItem(TOKEN_KEY);
                delete apiClient.defaults.headers.common['Authorization'];
            } finally {
                setIsLoading(false);
            }
        };

        loadUser();
    }, []);

    // Load profiles when user is authenticated
    const loadProfiles = useCallback(async () => {
        if (!user) return;
        
        try {
            const response = await apiClient.get('/api/profiles');
            if (response.data.success) {
                const loadedProfiles = response.data.data as Profile[];
                setProfiles(loadedProfiles);

                // Set active profile from localStorage or default
                const savedProfileId = localStorage.getItem(ACTIVE_PROFILE_KEY);
                if (savedProfileId) {
                    const saved = loadedProfiles.find(p => p.id === parseInt(savedProfileId, 10));
                    if (saved) {
                        setActiveProfileState(saved);
                        return;
                    }
                }

                // Fall back to default profile
                const defaultProfile = loadedProfiles.find(p => p.is_default === 1);
                if (defaultProfile) {
                    setActiveProfileState(defaultProfile);
                } else if (loadedProfiles.length > 0) {
                    setActiveProfileState(loadedProfiles[0]);
                }
            }
        } catch (error) {
            console.error('Failed to load profiles:', error);
        }
    }, [user]);

    useEffect(() => {
        if (user) {
            loadProfiles();
        }
    }, [user, loadProfiles]);

    const login = async (email: string, password: string) => {
        const response = await apiClient.post('/api/auth/login', { email, password });
        
        if (response.data.success) {
            const { token, user: userData } = response.data.data;
            localStorage.setItem(TOKEN_KEY, token);
            apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            setUser(userData);
        } else {
            throw new Error(response.data.error || 'Login failed');
        }
    };

    const register = async (username: string, email: string, password: string) => {
        const response = await apiClient.post('/api/auth/register', { username, email, password });
        
        if (response.data.success) {
            const { token, user: userData } = response.data.data;
            localStorage.setItem(TOKEN_KEY, token);
            apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            setUser(userData);
        } else {
            throw new Error(response.data.error || 'Registration failed');
        }
    };

    const logout = () => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(ACTIVE_PROFILE_KEY);
        delete apiClient.defaults.headers.common['Authorization'];
        setUser(null);
        setProfiles([]);
        setActiveProfileState(null);
    };

    const setActiveProfile = (profile: Profile) => {
        setActiveProfileState(profile);
        localStorage.setItem(ACTIVE_PROFILE_KEY, profile.id.toString());
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                profiles,
                activeProfile,
                login,
                register,
                logout,
                loadProfiles,
                setActiveProfile
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
