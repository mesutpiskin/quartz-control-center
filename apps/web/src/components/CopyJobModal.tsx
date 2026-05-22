'use client';

import { useState, useEffect } from 'react';
import { X, Copy, Loader2 } from 'lucide-react';

interface JobDetail {
    schedName: string;
    jobName: string;
    jobGroup: string;
    description?: string;
    jobClassName: string;
}

interface CopyJobModalProps {
    job: JobDetail | null;
    isOpen: boolean;
    onClose: () => void;
    onCopy: (targetJobName: string, targetJobGroup?: string) => Promise<void>;
}

export function CopyJobModal({ job, isOpen, onClose, onCopy }: CopyJobModalProps) {
    const [targetJobName, setTargetJobName] = useState('');
    const [targetJobGroup, setTargetJobGroup] = useState('');
    const [useSameGroup, setUseSameGroup] = useState(true);
    const [isCopying, setIsCopying] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (job) {
            setTargetJobName(`${job.jobName}_copy`);
            setTargetJobGroup(job.jobGroup);
            setUseSameGroup(true);
            setError(null);
        }
    }, [job]);

    if (!isOpen || !job) return null;

    const handleCopy = async () => {
        if (!targetJobName.trim()) {
            setError('Job name is required');
            return;
        }

        setIsCopying(true);
        setError(null);
        try {
            await onCopy(targetJobName.trim(), useSameGroup ? undefined : targetJobGroup.trim());
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to copy job');
        } finally {
            setIsCopying(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />
            
            <div className="absolute inset-y-0 right-0 max-w-lg w-full bg-white dark:bg-gray-800 shadow-2xl overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Copy Job</h2>
                        <p className="text-blue-100 text-sm mt-1 break-all">
                            Create a copy of {job.jobGroup}.{job.jobName}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-white hover:text-blue-100 transition-colors flex-shrink-0"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Source Job Info */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                            Source Job
                        </h3>
                        <div className="space-y-1">
                            <p className="text-lg font-medium text-gray-900 dark:text-white break-all">
                                {job.jobName}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400 break-all">
                                Group: {job.jobGroup}
                            </p>
                            <p className="text-xs font-mono text-gray-500 dark:text-gray-500 break-all">
                                {job.jobClassName}
                            </p>
                        </div>
                    </div>

                    {/* Target Job Fields */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            New Job Details
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label
                                    htmlFor="targetJobName"
                                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                                >
                                    Job Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    id="targetJobName"
                                    type="text"
                                    value={targetJobName}
                                    onChange={(e) => setTargetJobName(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                                             bg-white dark:bg-gray-900 text-gray-900 dark:text-white
                                             focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                                             placeholder-gray-400 dark:placeholder-gray-500"
                                    placeholder="Enter new job name..."
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="useSameGroup"
                                    checked={useSameGroup}
                                    onChange={(e) => setUseSameGroup(e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                />
                                <label
                                    htmlFor="useSameGroup"
                                    className="text-sm text-gray-700 dark:text-gray-300"
                                >
                                    Use same group as source job
                                </label>
                            </div>

                            {!useSameGroup && (
                                <div>
                                    <label
                                        htmlFor="targetJobGroup"
                                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                                    >
                                        Job Group
                                    </label>
                                    <input
                                        id="targetJobGroup"
                                        type="text"
                                        value={targetJobGroup}
                                        onChange={(e) => setTargetJobGroup(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                                                 bg-white dark:bg-gray-900 text-gray-900 dark:text-white
                                                 focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                                                 placeholder-gray-400 dark:placeholder-gray-500"
                                        placeholder="Enter job group..."
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex justify-end gap-3">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleCopy}
                            disabled={isCopying || !targetJobName.trim()}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                        >
                            {isCopying ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Copy className="h-4 w-4" />
                            )}
                            <span>Copy Job</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
