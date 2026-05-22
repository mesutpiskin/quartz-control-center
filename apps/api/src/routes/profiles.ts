import { Router, Response } from 'express';
import { authMiddleware, AuthenticatedRequest } from '../middleware/authMiddleware';
import {
    createNewProfile,
    getUserProfiles,
    getUserProfile,
    updateUserProfile,
    deleteUserProfile,
    setUserDefaultProfile,
    testProfileConnection,
    testConnection,
    ProfileError
} from '../services/profileService';

const router = Router();

// All profile routes require authentication
router.use(authMiddleware);

/**
 * @route GET /api/profiles
 * @desc Get all profiles for the authenticated user
 * @access Private
 */
router.get('/', (req: AuthenticatedRequest, res: Response) => {
    try {
        const profiles = getUserProfiles(req.user!.userId);

        // Mask passwords in response
        const maskedProfiles = profiles.map(p => ({
            ...p,
            password: '********'
        }));

        res.json({
            success: true,
            data: maskedProfiles
        });
    } catch (error) {
        console.error('Get profiles error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get profiles'
        });
    }
});

/**
 * @route POST /api/profiles
 * @desc Create a new database connection profile
 * @access Private
 */
router.post('/', (req: AuthenticatedRequest, res: Response) => {
    try {
        const profile = createNewProfile(req.user!.userId, req.body);

        res.status(201).json({
            success: true,
            message: 'Profile created successfully',
            data: {
                ...profile,
                password: '********'
            }
        });
    } catch (error) {
        if (error instanceof ProfileError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Create profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create profile'
        });
    }
});

/**
 * @route GET /api/profiles/:id
 * @desc Get a single profile by ID
 * @access Private
 */
router.get('/:id', (req: AuthenticatedRequest, res: Response) => {
    try {
        const profileId = parseInt(req.params.id, 10);
        if (isNaN(profileId)) {
            res.status(400).json({
                success: false,
                error: 'Invalid profile ID'
            });
            return;
        }

        const profile = getUserProfile(profileId, req.user!.userId);

        // Return full profile including password for connection context
        res.json({
            success: true,
            data: profile
        });
    } catch (error) {
        if (error instanceof ProfileError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get profile'
        });
    }
});

/**
 * @route PUT /api/profiles/:id
 * @desc Update a profile
 * @access Private
 */
router.put('/:id', (req: AuthenticatedRequest, res: Response) => {
    try {
        const profileId = parseInt(req.params.id, 10);
        if (isNaN(profileId)) {
            res.status(400).json({
                success: false,
                error: 'Invalid profile ID'
            });
            return;
        }

        const profile = updateUserProfile(profileId, req.user!.userId, req.body);

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                ...profile,
                password: '********'
            }
        });
    } catch (error) {
        if (error instanceof ProfileError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update profile'
        });
    }
});

/**
 * @route DELETE /api/profiles/:id
 * @desc Delete a profile
 * @access Private
 */
router.delete('/:id', (req: AuthenticatedRequest, res: Response) => {
    try {
        const profileId = parseInt(req.params.id, 10);
        if (isNaN(profileId)) {
            res.status(400).json({
                success: false,
                error: 'Invalid profile ID'
            });
            return;
        }

        deleteUserProfile(profileId, req.user!.userId);

        res.json({
            success: true,
            message: 'Profile deleted successfully'
        });
    } catch (error) {
        if (error instanceof ProfileError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Delete profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete profile'
        });
    }
});

/**
 * @route PUT /api/profiles/:id/default
 * @desc Set a profile as the default
 * @access Private
 */
router.put('/:id/default', (req: AuthenticatedRequest, res: Response) => {
    try {
        const profileId = parseInt(req.params.id, 10);
        if (isNaN(profileId)) {
            res.status(400).json({
                success: false,
                error: 'Invalid profile ID'
            });
            return;
        }

        const profile = setUserDefaultProfile(profileId, req.user!.userId);

        res.json({
            success: true,
            message: 'Default profile set successfully',
            data: {
                ...profile,
                password: '********'
            }
        });
    } catch (error) {
        if (error instanceof ProfileError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Set default profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to set default profile'
        });
    }
});

/**
 * @route POST /api/profiles/:id/test
 * @desc Test a profile's database connection
 * @access Private
 */
router.post('/:id/test', async (req: AuthenticatedRequest, res: Response) => {
    try {
        const profileId = parseInt(req.params.id, 10);
        if (isNaN(profileId)) {
            res.status(400).json({
                success: false,
                error: 'Invalid profile ID'
            });
            return;
        }

        const result = await testProfileConnection(profileId, req.user!.userId);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        if (error instanceof ProfileError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Test connection error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to test connection'
        });
    }
});

/**
 * @route POST /api/profiles/test-connection
 * @desc Test a database connection without saving (for form validation)
 * @access Private
 */
router.post('/test-connection', async (req: AuthenticatedRequest, res: Response) => {
    try {
        const result = await testConnection(req.body);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        if (error instanceof ProfileError) {
            res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
            return;
        }
        console.error('Test connection error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to test connection'
        });
    }
});

export default router;
