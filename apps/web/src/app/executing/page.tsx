'use client';

import { useState, useEffect, useMemo } from 'react';
import { useConnectionProfiles } from '@/hooks/useConnectionProfiles';
import { apiClient, withConnection } from '@/lib/api/client';
import { Play, RefreshCw, Activity } from 'lucide-react';
import { DataTable } from '@/components/DataTable';
import { ColumnDef } from '@tanstack/react-table';

interface ExecutingJob {
    entryId: string;
    triggerName: string;
    triggerGroup: string;
    instanceName: string;
    firedTime: number;
    jobName: string;
    jobGroup: string;
    state: string;
}

export default function ExecutingPage() {
    const { connection, hasConnection } = useConnectionProfiles();
    const [executingJobs, setExecutingJobs] = useState<ExecutingJob[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [autoRefresh, setAutoRefresh] = useState(true);

    const loadExecutingJobs = async () => {
        if (!connection) return;

        setIsLoading(true);
        try {
            const response = await apiClient.post(
                '/api/triggers/executing',
                withConnection(connection)
            );
            setExecutingJobs(response.data.executingJobs);
        } catch (error: any) {
            console.error('Failed to load executing jobs:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (hasConnection) {
            loadExecutingJobs();
        }
    }, [hasConnection]);

    // Auto-refresh every 5 seconds
    useEffect(() => {
        if (!autoRefresh || !hasConnection) return;

        const interval = setInterval(loadExecutingJobs, 5000);
        return () => clearInterval(interval);
    }, [autoRefresh, hasConnection]);

    const formatDuration = (timestamp: number) => {
        const duration = Date.now() - timestamp;
        const seconds = Math.floor(duration / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);

        if (hours > 0) {
            return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    };

    const columns = useMemo<ColumnDef<ExecutingJob>[]>(
        () => [
            {
                accessorKey: 'jobName',
                header: 'Job',
                cell: ({ row }) => (
                    <div className="flex items-center">
                        <div className="relative mr-3">
                            <Play className="h-5 w-5 text-green-600 dark:text-green-400" />
                            <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                            </span>
                        </div>
                        <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {row.original.jobName}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                {row.original.jobGroup}
                            </div>
                        </div>
                    </div>
                ),
                enableSorting: true,
                enableColumnFilter: true,
            },
            {
                accessorKey: 'firedTime',
                header: 'Run Time',
                cell: ({ row }) => (
                    <div>
                        <div className="text-sm text-gray-900 dark:text-white">
                            {formatDuration(row.original.firedTime)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            {new Date(row.original.firedTime).toLocaleTimeString()}
                        </div>
                    </div>
                ),
            },
            {
                accessorKey: 'triggerName',
                header: 'Trigger',
                cell: ({ row }) => (
                    <div>
                        <div className="text-sm text-gray-900 dark:text-white">
                            {row.original.triggerName}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            {row.original.triggerGroup}
                        </div>
                    </div>
                ),
            },
            {
                accessorKey: 'instanceName',
                header: 'Instance',
                cell: ({ row }) => (
                    <div className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                        {row.original.instanceName}
                    </div>
                ),
            },
            {
                id: 'status',
                header: 'Status',
                cell: () => (
                    <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 animate-pulse">
                        Running
                    </span>
                ),
            },
        ],
        []
    );

    if (!hasConnection) {
        return (
            <div className="text-center py-12">
                <Activity className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    No Database Connection
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                    Please configure your database connection in Settings
                </p>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto">
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                        Executing Jobs
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400">
                        Real-time view of currently running jobs
                    </p>
                </div>
                <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            checked={autoRefresh}
                            onChange={(e) => setAutoRefresh(e.target.checked)}
                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">Auto-refresh (5s)</span>
                    </label>
                    <button
                        onClick={loadExecutingJobs}
                        disabled={isLoading}
                        className="bg-sage-200 hover:bg-sage-300 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center space-x-2"
                    >
                        <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={executingJobs}
                searchPlaceholder="Search executing jobs..."
                defaultPageSize={10}
            />

            <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                    <strong>Currently Executing:</strong> {executingJobs.length} job(s)
                </p>
            </div>
        </div>
    );
}
