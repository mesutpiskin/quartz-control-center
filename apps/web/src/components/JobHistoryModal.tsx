'use client';

import { useState, useEffect } from 'react';
import { X, History, Clock, Server, RefreshCw, Loader2 } from 'lucide-react';

interface JobExecution {
    entryId: string;
    triggerName: string;
    triggerGroup: string;
    firedTime: number;
    scheduledTime: number;
    state: string;
    instanceName: string;
}

interface JobHistoryModalProps {
    jobName: string;
    jobGroup: string;
    isOpen: boolean;
    onClose: () => void;
    onFetchHistory: () => Promise<JobExecution[]>;
}

export function JobHistoryModal({ jobName, jobGroup, isOpen, onClose, onFetchHistory }: JobHistoryModalProps) {
    const [history, setHistory] = useState<JobExecution[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadHistory = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await onFetchHistory();
            setHistory(data);
        } catch (err: any) {
            setError(err.message || 'Failed to load history');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            loadHistory();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleString();
    };

    const getStateColor = (state: string) => {
        switch (state.toUpperCase()) {
            case 'EXECUTING':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'ACQUIRED':
                return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
            case 'COMPLETE':
                return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'ERROR':
            case 'FAILED':
                return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />
            
            <div className="absolute inset-y-0 right-0 max-w-2xl w-full bg-white dark:bg-gray-800 shadow-2xl overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <History className="h-6 w-6 text-white" />
                        <div>
                            <h2 className="text-2xl font-bold text-white">Execution History</h2>
                            <p className="text-purple-100 text-sm mt-1 break-all">
                                {jobGroup}.{jobName}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={loadHistory}
                            disabled={isLoading}
                            className="p-2 text-white hover:bg-white/20 rounded-lg transition-colors"
                            title="Refresh"
                        >
                            <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
                        </button>
                        <button
                            onClick={onClose}
                            className="text-white hover:text-purple-100 transition-colors"
                        >
                            <X className="h-6 w-6" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    {isLoading && history.length === 0 ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                        </div>
                    ) : error ? (
                        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                        </div>
                    ) : history.length === 0 ? (
                        <div className="text-center py-12">
                            <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                No Execution History
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 text-sm">
                                No recent executions found for this job.
                                <br />
                                Note: Quartz only keeps currently executing jobs in fired_triggers.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                Showing {history.length} execution(s)
                            </p>
                            
                            <div className="space-y-3">
                                {history.map((execution) => (
                                    <div
                                        key={execution.entryId}
                                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                    >
                                        <div className="flex items-start justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStateColor(execution.state)}`}>
                                                    {execution.state}
                                                </span>
                                            </div>
                                            <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                                                {execution.entryId}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div className="flex items-center gap-2">
                                                <Clock className="h-4 w-4 text-gray-400" />
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">Fired Time</p>
                                                    <p className="text-gray-900 dark:text-white">
                                                        {formatDate(execution.firedTime)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Clock className="h-4 w-4 text-gray-400" />
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">Scheduled Time</p>
                                                    <p className="text-gray-900 dark:text-white">
                                                        {formatDate(execution.scheduledTime)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Server className="h-4 w-4 text-gray-400" />
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">Instance</p>
                                                    <p className="text-gray-900 dark:text-white font-mono text-xs">
                                                        {execution.instanceName}
                                                    </p>
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">Trigger</p>
                                                <p className="text-gray-900 dark:text-white text-xs">
                                                    {execution.triggerGroup}.{execution.triggerName}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
