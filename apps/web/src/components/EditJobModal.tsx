'use client';

import { useState, useEffect } from 'react';
import { X, Save, Loader2 } from 'lucide-react';

interface JobDetail {
    schedName: string;
    jobName: string;
    jobGroup: string;
    description?: string;
    jobClassName: string;
}

interface EditJobModalProps {
    job: JobDetail | null;
    isOpen: boolean;
    onClose: () => void;
    onSave: (description: string) => Promise<void>;
}

export function EditJobModal({ job, isOpen, onClose, onSave }: EditJobModalProps) {
    const [description, setDescription] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (job) {
            setDescription(job.description || '');
            setError(null);
        }
    }, [job]);

    if (!isOpen || !job) return null;

    const handleSave = async () => {
        setIsSaving(true);
        setError(null);
        try {
            await onSave(description);
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to save job');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-hidden">
            <div className="absolute inset-0 bg-black/50" onClick={onClose} />
            
            <div className="absolute inset-y-0 right-0 max-w-lg w-full bg-white dark:bg-gray-800 shadow-2xl overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-sage-200 to-sage-300 px-6 py-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Edit Job</h2>
                        <p className="text-sage-50 text-sm mt-1 break-all">
                            {job.jobGroup}.{job.jobName}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-white hover:text-sage-50 transition-colors"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Job Info (Read-only) */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            Job Information
                        </h3>
                        <div className="space-y-2">
                            <div className="flex items-center py-2 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-1/3 flex-shrink-0">
                                    Job Name
                                </span>
                                <span className="text-sm text-gray-900 dark:text-white w-2/3 break-all">
                                    {job.jobName}
                                </span>
                            </div>
                            <div className="flex items-center py-2 border-b border-gray-100 dark:border-gray-700">
                                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-1/3 flex-shrink-0">
                                    Group
                                </span>
                                <span className="text-sm text-gray-900 dark:text-white w-2/3 break-all">
                                    {job.jobGroup}
                                </span>
                            </div>
                            <div className="flex items-center py-2">
                                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-1/3">
                                    Class
                                </span>
                                <span className="text-sm text-gray-900 dark:text-white w-2/3 font-mono text-xs break-all">
                                    {job.jobClassName}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Editable Fields */}
                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                            Editable Properties
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label
                                    htmlFor="description"
                                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                                >
                                    Description
                                </label>
                                <textarea
                                    id="description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    rows={4}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                                             bg-white dark:bg-gray-900 text-gray-900 dark:text-white
                                             focus:ring-2 focus:ring-sage-200 focus:border-sage-200
                                             placeholder-gray-400 dark:placeholder-gray-500"
                                    placeholder="Enter job description..."
                                />
                            </div>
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
                            onClick={handleSave}
                            disabled={isSaving}
                            className="flex items-center gap-2 px-4 py-2 bg-sage-200 hover:bg-sage-300 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                        >
                            {isSaving ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="h-4 w-4" />
                            )}
                            <span>Save Changes</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
