import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../services/authService';

/**
 * Extended Express Request with user information
 */
export interface AuthenticatedRequest extends Request {
    user?: JwtPayload;
}

/**
 * Authentication middleware
 * Verifies JWT token from Authorization header and attaches user info to request
 */
export function authMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): void {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        res.status(401).json({
            error: 'Authentication required',
            message: 'No authorization header provided'
        });
        return;
    }

    // Support both "Bearer <token>" and just "<token>"
    const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : authHeader;

    if (!token) {
        res.status(401).json({
            error: 'Authentication required',
            message: 'No token provided'
        });
        return;
    }

    try {
        const payload = verifyToken(token);
        req.user = payload;
        next();
    } catch (error) {
        res.status(401).json({
            error: 'Authentication failed',
            message: error instanceof Error ? error.message : 'Invalid token'
        });
    }
}

/**
 * Optional auth middleware
 * Attempts to verify token but allows request to proceed even if not authenticated
 */
export function optionalAuthMiddleware(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): void {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        next();
        return;
    }

    const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : authHeader;

    if (!token) {
        next();
        return;
    }

    try {
        const payload = verifyToken(token);
        req.user = payload;
    } catch {
        // Ignore token errors for optional auth
    }

    next();
}
