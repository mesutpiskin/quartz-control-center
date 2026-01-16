'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

// Routes that don't require authentication
const PUBLIC_ROUTES = ['/login', '/register'];

interface AuthLayoutProps {
    children: React.ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

    useEffect(() => {
        if (isLoading) return;

        if (!isAuthenticated && !isPublicRoute) {
            // Redirect to login if not authenticated and trying to access protected route
            router.push('/login');
        } else if (isAuthenticated && isPublicRoute) {
            // Redirect to home if authenticated and trying to access login/register
            router.push('/');
        }
    }, [isAuthenticated, isLoading, isPublicRoute, router]);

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

    // For public routes (login/register), render children directly (they handle their own layout)
    if (isPublicRoute) {
        if (isAuthenticated) {
            // Still loading redirect...
            return (
                <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                </div>
            );
        }
        return <>{children}</>;
    }

    // For protected routes, check auth
    if (!isAuthenticated) {
        // Still loading redirect...
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
            </div>
        );
    }

    // Authenticated user accessing protected route
    return <>{children}</>;
}
