'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { AuthLayout } from './AuthLayout';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Loader2 } from 'lucide-react';

// Routes that don't require the main app shell (sidebar/header)
const PUBLIC_ROUTES = ['/login', '/register'];

interface AppShellProps {
    children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
    const { isLoading } = useAuth();
    const pathname = usePathname();
    const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

    // Show loading state while checking auth
    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                    <p className="text-gray-600 dark:text-gray-400">Loading...</p>
                </div>
            </div>
        );
    }

    // Public routes (login/register) render without sidebar/header
    if (isPublicRoute) {
        return (
            <AuthLayout>
                {children}
            </AuthLayout>
        );
    }

    // Protected routes render with full app shell
    return (
        <AuthLayout>
            <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
                <Sidebar />
                <div className="flex-1 flex flex-col overflow-hidden">
                    <Header />
                    <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
                        {children}
                    </main>
                </div>
            </div>
        </AuthLayout>
    );
}
