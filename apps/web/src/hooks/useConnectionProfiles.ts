'use client';

import { useAuth } from '@/contexts/AuthContext';
import { apiClient, DatabaseConnection } from '@/lib/api/client';
import { ConnectionProfile } from '@/lib/types/profiles';

// Mapper to convert AuthContext Profile to ConnectionProfile
const mapToConnectionProfile = (profile: any): ConnectionProfile => ({
    id: profile.id.toString(),
    name: profile.name,
    createdAt: profile.created_at,
    connection: {
        databaseType: profile.db_type,
        host: profile.host,
        port: profile.port,
        database: profile.database_name,
        username: profile.username,
        password: profile.password,
        schema: profile.schema_name
    }
});

export const useConnectionProfiles = () => {
    const { profiles: authProfiles, activeProfile: authActiveProfile, loadProfiles: refreshAuthProfiles } = useAuth();

    // Derived state from AuthContext
    const profiles: ConnectionProfile[] = authProfiles.map(mapToConnectionProfile);
    const activeProfile: ConnectionProfile | undefined = authActiveProfile ? mapToConnectionProfile(authActiveProfile) : undefined;
    
    const connection = activeProfile?.connection || null;
    const hasConnection = !!connection;

    const addProfile = async (name: string, connection: DatabaseConnection) => {
        try {
            await apiClient.post('/api/profiles', {
                name,
                db_type: connection.databaseType,
                host: connection.host,
                port: connection.port,
                database_name: connection.database,
                username: connection.username,
                password: connection.password,
                schema_name: connection.schema
            });
            await refreshAuthProfiles();
            return true;
        } catch (error) {
            throw error;
        }
    };

    const updateProfile = async (id: string, name: string, connection: DatabaseConnection) => {
        try {
            await apiClient.put(`/api/profiles/${id}`, {
                name,
                db_type: connection.databaseType,
                host: connection.host,
                port: connection.port,
                database_name: connection.database,
                username: connection.username,
                password: connection.password,
                schema_name: connection.schema
            });
            await refreshAuthProfiles();
        } catch (error) {
            throw error;
        }
    };

    const deleteProfile = async (id: string) => {
        try {
            await apiClient.delete(`/api/profiles/${id}`);
            await refreshAuthProfiles();
        } catch (error) {
            console.error('Failed to delete profile:', error);
        }
    };

    const setActiveProfile = async (id: string) => {
        try {
            await apiClient.put(`/api/profiles/${id}/default`);
            await refreshAuthProfiles(); 
            // process of reloading profiles in AuthContext handles setting the active profile logic
        } catch (error) {
            console.error('Failed to set active profile:', error);
        }
    };

    const exportProfiles = (): string => {
        return JSON.stringify(profiles, null, 2);
    };

    const importProfiles = async (jsonString: string): Promise<number> => {
       // Minimal implementation
       return 0; 
    };

    return {
        profiles,
        activeProfile,
        connection,
        hasConnection,
        isLoaded: true, // AuthContext handles loading, assumed loaded if hook is usable or minimal delay
        addProfile,
        updateProfile,
        deleteProfile,
        setActiveProfile,
        exportProfiles,
        importProfiles,
    };
};
