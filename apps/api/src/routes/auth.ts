import { Router, Request, Response } from 'express';
import { register, login, getUserById, AuthError } from '../services/authService';
import { authMiddleware, AuthenticatedRequest } from '../middleware/authMiddleware';

const router = Router();

/**
 * @route POST /api/auth/register
 * @desc Register a new user
 * @access Public
 */
router.post('/register', async (req: Request, res: Response) => {
    try {
        const { username, email, password } = req.body;

        const result = await register({ username, email, password });

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: result
        });
    } catch (error) {
        if (error instanceof AuthError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            error: 'Registration failed'
        });
    }
});

/**
 * @route POST /api/auth/login
 * @desc Login user and return JWT token
 * @access Public
 */
router.post('/login', async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const result = await login({ email, password });

        res.json({
            success: true,
            message: 'Login successful',
            data: result
        });
    } catch (error) {
        if (error instanceof AuthError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            error: 'Login failed'
        });
    }
});

/**
 * @route GET /api/auth/me
 * @desc Get current user information
 * @access Private
 */
router.get('/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
    try {
        if (!req.user) {
            res.status(401).json({
                success: false,
                error: 'Not authenticated'
            });
            return;
        }

        const user = getUserById(req.user.userId);

        if (!user) {
            res.status(404).json({
                success: false,
                error: 'User not found'
            });
            return;
        }

        res.json({
            success: true,
            data: {
                user
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get user information'
        });
    }
});

/**
 * @route POST /api/auth/logout
 * @desc Logout user (client-side token removal, server-side is a no-op for JWT)
 * @access Public
 */
router.post('/logout', (_req: Request, res: Response) => {
    // With JWT, logout is handled client-side by removing the token
    // This endpoint exists for completeness and potential future token blacklisting
    res.json({
        success: true,
        message: 'Logout successful'
    });
});

export default router;
