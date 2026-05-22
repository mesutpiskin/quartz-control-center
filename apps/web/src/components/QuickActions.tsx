'use client';

import { useState } from 'react';
import { PlayCircle, PauseCircle, RefreshCw, Loader2, AlertTriangle } from 'lucide-react';
import { apiClient, DatabaseConnection, withConnection } from '@/lib/api/client';

interface QuickActionsProps {
    connection: DatabaseConnection;
    onRefresh: () => void;
}

export function QuickActions({ connection, onRefresh }: QuickActionsProps) {
    const [isLoading, setIsLoading] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const handleAction = async (action: 'pause' | 'resume') => {
        if (!confirm(`Are you sure you want to ${action} ALL triggers? This will affect the entire scheduler.`)) {
            return;
        }

        setIsLoading(action);
        setError(null);
        setSuccessMessage(null);

        try {
            const endpoint = action === 'pause' ? '/api/scheduler/pause-all' : '/api/scheduler/resume-all';
            
            await apiClient.post(endpoint, withConnection(connection));
            
            setSuccessMessage(`Successfully ${action}d all triggers.`);
            setTimeout(() => setSuccessMessage(null), 3000);
            onRefresh();
        } catch (err: any) {
            setError(err.message || `Failed to ${action} scheduler`);
        } finally {
            setIsLoading(null);
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Quick Actions
            </h2>
            
            <div className="space-y-3">
                <button
                    onClick={() => handleAction('pause')}
                    disabled={!!isLoading}
                    className="w-full flex items-center justify-between p-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors disabled:opacity-50"
                >
                    <div className="flex items-center gap-3">
                        {isLoading === 'pause' ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <PauseCircle className="h-5 w-5" />
                        )}
                        <span className="font-medium">Pause All Triggers</span>
                    </div>
                </button>

                <button
                    onClick={() => handleAction('resume')}
                    disabled={!!isLoading}
                    className="w-full flex items-center justify-between p-3 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors disabled:opacity-50"
                >
                    <div className="flex items-center gap-3">
                        {isLoading === 'resume' ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <PlayCircle className="h-5 w-5" />
                        )}
                        <span className="font-medium">Resume All Triggers</span>
                    </div>
                </button>

                <div className="h-px bg-gray-200 dark:bg-gray-700 my-2" />

                <button
                    onClick={onRefresh}
                    className="w-full flex items-center justify-center gap-2 p-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                    <RefreshCw className="h-4 w-4" />
                    <span>Refresh Statistics</span>
                </button>
            </div>

            {/* Feedback Messages */}
            {error && (
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg">
                    {error}
                </div>
            )}
            {successMessage && (
                <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-sm rounded-lg">
                    {successMessage}
                </div>
            )}
        </div>
    );
}
