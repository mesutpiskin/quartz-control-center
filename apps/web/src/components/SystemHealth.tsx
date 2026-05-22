'use client';

import { useEffect, useState } from 'react';
import { Server, Database, Clock, Activity, Loader2 } from 'lucide-react';
import { apiClient, DatabaseConnection, withConnection } from '@/lib/api/client';

interface SchedulerInfo {
    schedName: string;
    instanceName: string;
    lastCheckinTime: number;
    checkinInterval: number;
}

interface SystemHealthProps {
    connection: DatabaseConnection;
}

export function SystemHealth({ connection }: SystemHealthProps) {
    const [schedulers, setSchedulers] = useState<SchedulerInfo[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadSchedulerInfo = async () => {
             // Avoid double fetch if connection is missing
             if (!connection) return;

             try {
                const response = await apiClient.post('/api/scheduler/info', withConnection(connection));
                setSchedulers(response.data.schedulerInfo);
            } catch (err) {
                console.error('Failed to load scheduler info', err);
            } finally {
                setIsLoading(false);
            }
        };

        loadSchedulerInfo();
        const interval = setInterval(loadSchedulerInfo, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, [connection]);

    const formatTime = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString();
    };

    const isHealthy = (lastCheckin: number, interval: number) => {
        // Healthy if checkin was within last (interval * 1.5) ms
        const now = Date.now();
        const diff = now - lastCheckin;
        return diff < interval * 2; // Allowing 2x miss for safety
    };

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 p-6 h-full">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-500" />
                System Health
            </h2>

            <div className="space-y-4">
                {/* Database Connection */}
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <Database className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Active Database</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 break-all">
                                {connection.host} / {connection.database}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-xs text-green-600 dark:text-green-400 font-medium">Connected</span>
                    </div>
                </div>

                {/* Scheduler Instances */}
                <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                        Scheduler Instances
                    </h3>

                    <div className="max-h-[300px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                        {isLoading ? (
                            <div className="flex items-center justify-center p-4">
                                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                            </div>
                        ) : schedulers.length === 0 ? (
                             <div className="text-center p-4 text-sm text-gray-500 dark:text-gray-400 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                                 No active scheduler instances found.
                             </div>
                        ) : (
                            schedulers.map((sched) => {
                                const healthy = isHealthy(sched.lastCheckinTime, sched.checkinInterval);
                                return (
                                    <div 
                                        key={sched.instanceName}
                                        className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <Server className="h-4 w-4 text-gray-400" />
                                                <span className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[150px]" title={sched.instanceName}>
                                                    {sched.instanceName}
                                                </span>
                                            </div>
                                            {healthy ? (
                                                <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-full">
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="px-2 py-0.5 text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full">
                                                    Inactive?
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                                            <div className="flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                <span>Last: {formatTime(sched.lastCheckinTime)}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
