'use client';

import { useState, useEffect } from 'react';
import { useAuth, Profile } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api/client';
import {
    Database,
    CheckCircle,
    XCircle,
    Save,
    TestTube,
    Plus,
    Trash2,
    Edit2,
    Star,
    Server,
    Loader2,
    X
} from 'lucide-react';

interface SchemaInfo {
    schemaName: string;
    hasQuartzTables: boolean;
    quartzTables: string[];
}

interface ProfileFormData {
    name: string;
    db_type: 'postgresql' | 'sqlserver' | 'mysql' | 'oracle';
    host: string;
    port: number;
    database_name: string;
    username: string;
    password: string;
    schema_name: string;
}

const initialFormData: ProfileFormData = {
    name: '',
    db_type: 'postgresql',
    host: 'localhost',
    port: 5432,
    database_name: '',
    username: '',
    password: '',
    schema_name: 'public'
};

const dbPortDefaults: Record<string, number> = {
    postgresql: 5432,
    sqlserver: 1433,
    mysql: 3306,
    oracle: 1521
};

export default function ConnectionsPage() {
    const { profiles, loadProfiles, activeProfile, setActiveProfile } = useAuth();
    const [formData, setFormData] = useState<ProfileFormData>(initialFormData);
    const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [schemas, setSchemas] = useState<SchemaInfo[]>([]);
    const [isTestingConnection, setIsTestingConnection] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [testResult, setTestResult] = useState<{
        success: boolean;
        message: string;
    } | null>(null);

    // Update port when db_type changes
    useEffect(() => {
        if (!editingProfile) {
            setFormData(prev => ({
                ...prev,
                port: dbPortDefaults[prev.db_type] || 5432
            }));
        }
    }, [formData.db_type, editingProfile]);

    const openCreateModal = () => {
        setFormData(initialFormData);
        setEditingProfile(null);
        setTestResult(null);
        setSchemas([]);
        setIsModalOpen(true);
    };

    const openEditModal = (profile: Profile) => {
        setFormData({
            name: profile.name,
            db_type: profile.db_type as ProfileFormData['db_type'],
            host: profile.host,
            port: profile.port,
            database_name: profile.database_name,
            username: profile.username,
            password: '',
            schema_name: profile.schema_name || 'public'
        });
        setEditingProfile(profile);
        setTestResult(null);
        setSchemas([]);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingProfile(null);
        setFormData(initialFormData);
        setTestResult(null);
        setSchemas([]);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'port' ? parseInt(value) || 5432 : value,
        }));
    };

    const testConnection = async () => {
        setIsTestingConnection(true);
        setTestResult(null);
        setSchemas([]);

        try {
            // Use the API profiles test endpoint
            const response = await apiClient.post('/api/profiles/test-connection', formData);

            if (response.data.success && response.data.data.success) {
                setTestResult({
                    success: true,
                    message: response.data.data.message || 'Connection successful!',
                });

                // Try to load schemas for schema selection
                try {
                    const schemasResponse = await apiClient.post('/api/database/schemas-with-quartz', {
                        connection: {
                            host: formData.host,
                            port: formData.port,
                            database: formData.database_name,
                            username: formData.username,
                            password: formData.password,
                            schema: formData.schema_name,
                            databaseType: formData.db_type
                        }
                    });
                    if (schemasResponse.data.schemas) {
                        setSchemas(schemasResponse.data.schemas);
                    }
                } catch {
                    // Schema loading is optional
                }
            } else {
                setTestResult({
                    success: false,
                    message: response.data.data?.message || response.data.error || 'Connection failed',
                });
            }
        } catch (error: unknown) {
            const axiosError = error as { response?: { data?: { error?: string } }; message?: string };
            setTestResult({
                success: false,
                message: axiosError.response?.data?.error || axiosError.message || 'Connection failed',
            });
        } finally {
            setIsTestingConnection(false);
        }
    };

    const saveProfile = async () => {
        if (!formData.name.trim()) {
            alert('Please enter a profile name');
            return;
        }

        setIsSaving(true);
        try {
            if (editingProfile) {
                // Update existing profile
                const updateData: Partial<ProfileFormData> = { ...formData };
                if (!updateData.password) {
                    delete updateData.password;
                }
                await apiClient.put(`/api/profiles/${editingProfile.id}`, updateData);
            } else {
                // Create new profile
                await apiClient.post('/api/profiles', formData);
            }
            await loadProfiles();
            closeModal();
        } catch (error: unknown) {
            const axiosError = error as { response?: { data?: { error?: string } } };
            alert(`Failed to save profile: ${axiosError.response?.data?.error || 'Unknown error'}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteProfile = async (profile: Profile) => {
        if (!window.confirm(`Are you sure you want to delete "${profile.name}"?`)) {
            return;
        }

        try {
            await apiClient.delete(`/api/profiles/${profile.id}`);
            await loadProfiles();
        } catch (error: unknown) {
            const axiosError = error as { response?: { data?: { error?: string } } };
            alert(axiosError.response?.data?.error || 'Failed to delete profile');
        }
    };

    const handleSetDefault = async (profile: Profile) => {
        try {
            await apiClient.put(`/api/profiles/${profile.id}/default`);
            await loadProfiles();
        } catch (error: unknown) {
            const axiosError = error as { response?: { data?: { error?: string } } };
            alert(axiosError.response?.data?.error || 'Failed to set default profile');
        }
    };

    const getDbTypeLabel = (dbType: string) => {
        const labels: Record<string, string> = {
            postgresql: 'PostgreSQL',
            sqlserver: 'SQL Server',
            mysql: 'MySQL',
            oracle: 'Oracle'
        };
        return labels[dbType] || dbType;
    };

    const getDbTypeColor = (dbType: string) => {
        const colors: Record<string, string> = {
            postgresql: 'bg-blue-500',
            sqlserver: 'bg-red-500',
            mysql: 'bg-orange-500',
            oracle: 'bg-purple-500'
        };
        return colors[dbType] || 'bg-gray-500';
    };

    return (
        <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                        Quartz Connections
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400">
                        Manage your Quartz database connections
                    </p>
                    <div className="mt-2 flex items-center space-x-2">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Supported:</span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                            PostgreSQL
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                            SQL Server
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                            MySQL
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                            Oracle
                        </span>
                    </div>
                </div>

                <button
                    onClick={openCreateModal}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl"
                >
                    <Plus className="w-5 h-5" />
                    Add Connection
                </button>
            </div>

            {/* Profiles Grid */}
            {profiles.length === 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
                    <Database className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        No Connections Yet
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Create a connection to your Quartz database to get started
                    </p>
                    <button
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        <Plus className="w-5 h-5" />
                        Create Connection
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {profiles.map((profile) => (
                        <div
                            key={profile.id}
                            className={`relative bg-white dark:bg-gray-800 rounded-xl border-2 p-5 transition-all hover:shadow-lg ${
                                activeProfile?.id === profile.id
                                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                            }`}
                        >
                            {/* Default Badge */}
                            {profile.is_default === 1 && (
                                <div className="absolute -top-2 -right-2 bg-yellow-500 text-white text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1">
                                    <Star className="w-3 h-3" />
                                    Default
                                </div>
                            )}

                            {/* DB Type Badge */}
                            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 ${getDbTypeColor(profile.db_type)} text-white text-xs font-medium rounded-full mb-3`}>
                                <Server className="w-3 h-3" />
                                {getDbTypeLabel(profile.db_type)}
                            </div>

                            {/* Profile Info */}
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                {profile.name}
                            </h3>
                            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1 font-mono">
                                <p>{profile.host}:{profile.port}</p>
                                <p className="text-xs">{profile.database_name}</p>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    onClick={() => setActiveProfile(profile)}
                                    className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-colors ${
                                        activeProfile?.id === profile.id
                                            ? 'bg-blue-500 text-white'
                                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                                    }`}
                                >
                                    {activeProfile?.id === profile.id ? 'Active' : 'Use'}
                                </button>
                                <button
                                    onClick={() => handleSetDefault(profile)}
                                    className="p-2 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors"
                                    title="Set as default"
                                >
                                    <Star className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => openEditModal(profile)}
                                    className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                    title="Edit"
                                >
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDeleteProfile(profile)}
                                    className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    title="Delete"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                                {editingProfile ? 'Edit Connection' : 'New Connection'}
                            </h2>
                            <button
                                onClick={closeModal}
                                className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-4">
                            {/* Profile Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Connection Name *
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    placeholder="Production DB, Staging DB..."
                                />
                            </div>

                            {/* Database Type */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Database Type
                                </label>
                                <select
                                    name="db_type"
                                    value={formData.db_type}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                >
                                    <option value="postgresql">PostgreSQL</option>
                                    <option value="sqlserver">SQL Server</option>
                                    <option value="mysql">MySQL</option>
                                    <option value="oracle">Oracle</option>
                                </select>
                            </div>

                            {/* Host & Port */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Host
                                    </label>
                                    <input
                                        type="text"
                                        name="host"
                                        value={formData.host}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="localhost"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Port
                                    </label>
                                    <input
                                        type="number"
                                        name="port"
                                        value={formData.port}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    />
                                </div>
                            </div>

                            {/* Database Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Database Name
                                </label>
                                <input
                                    type="text"
                                    name="database_name"
                                    value={formData.database_name}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    placeholder="quartz"
                                />
                            </div>

                            {/* Username & Password */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Username
                                    </label>
                                    <input
                                        type="text"
                                        name="username"
                                        value={formData.username}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="postgres"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Password {editingProfile && <span className="text-gray-500 text-xs">(leave empty to keep)</span>}
                                    </label>
                                    <input
                                        type="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            {/* Schema */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Schema <span className="text-gray-500">(optional)</span>
                                </label>
                                {schemas.length > 0 ? (
                                    <select
                                        name="schema_name"
                                        value={formData.schema_name}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    >
                                        {schemas.map(schema => (
                                            <option key={schema.schemaName} value={schema.schemaName}>
                                                {schema.schemaName} {schema.hasQuartzTables ? '✓ (Has Quartz tables)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type="text"
                                        name="schema_name"
                                        value={formData.schema_name}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        placeholder="public"
                                    />
                                )}
                            </div>

                            {/* Test Result */}
                            {testResult && (
                                <div className={`flex items-center gap-3 p-4 rounded-xl ${
                                    testResult.success
                                        ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400'
                                        : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400'
                                }`}>
                                    {testResult.success ? (
                                        <CheckCircle className="w-5 h-5 flex-shrink-0" />
                                    ) : (
                                        <XCircle className="w-5 h-5 flex-shrink-0" />
                                    )}
                                    <span className="text-sm">{testResult.message}</span>
                                </div>
                            )}

                            {/* Actions */}
                            <div className="flex items-center gap-3 pt-4">
                                <button
                                    onClick={testConnection}
                                    disabled={isTestingConnection}
                                    className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
                                >
                                    {isTestingConnection ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <TestTube className="w-4 h-4" />
                                    )}
                                    Test Connection
                                </button>
                                <div className="flex-1" />
                                <button
                                    onClick={closeModal}
                                    className="px-4 py-2 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={saveProfile}
                                    disabled={isSaving || !formData.name.trim()}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
                                >
                                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                                    <Save className="w-4 h-4" />
                                    {editingProfile ? 'Update' : 'Save'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
