import {
    createProfile,
    getProfilesByUserId,
    getProfileById,
    getProfileByIdAndUser,
    updateProfile as updateProfileDb,
    deleteProfile as deleteProfileDb,
    setDefaultProfile as setDefaultProfileDb,
    getDefaultProfile as getDefaultProfileDb,
    Profile,
    CreateProfileInput,
    UpdateProfileInput
} from '../db/authDatabase';
import { connectionManager } from '../db/connectionManager';
import { DatabaseType, DatabaseConnection } from '../db/databaseTypes';

/**
 * Profile Service
 * Manages database connection profiles for users
 */

export class ProfileError extends Error {
    constructor(
        message: string,
        public statusCode: number = 400
    ) {
        super(message);
        this.name = 'ProfileError';
    }
}

export interface ProfileInput {
    name: string;
    db_type: string;
    host: string;
    port: number;
    database_name: string;
    username: string;
    password: string;
    schema_name?: string;
}

/**
 * Validate database type
 */
function validateDbType(dbType: string): DatabaseType {
    const validTypes = ['postgresql', 'sqlserver', 'mysql', 'oracle'];
    const normalized = dbType.toLowerCase();
    
    if (!validTypes.includes(normalized)) {
        throw new ProfileError(`Invalid database type. Must be one of: ${validTypes.join(', ')}`, 400);
    }

    return normalized as DatabaseType;
}

/**
 * Convert profile to database connection config
 */
export function profileToConnection(profile: Profile): DatabaseConnection {
    return {
        databaseType: profile.db_type as DatabaseType,
        host: profile.host,
        port: profile.port,
        database: profile.database_name,
        username: profile.username,
        password: profile.password,
        schema: profile.schema_name || undefined
    };
}

/**
 * Create a new database connection profile
 */
export function createNewProfile(userId: number, input: ProfileInput): Profile {
    // Validate database type
    const dbType = validateDbType(input.db_type);

    // Validate required fields
    if (!input.name || input.name.trim().length === 0) {
        throw new ProfileError('Profile name is required', 400);
    }
    if (!input.host) {
        throw new ProfileError('Host is required', 400);
    }
    if (!input.port || input.port < 1 || input.port > 65535) {
        throw new ProfileError('Port must be between 1 and 65535', 400);
    }
    if (!input.database_name) {
        throw new ProfileError('Database name is required', 400);
    }
    if (!input.username) {
        throw new ProfileError('Username is required', 400);
    }
    if (!input.password) {
        throw new ProfileError('Password is required', 400);
    }

    const profileInput: CreateProfileInput = {
        user_id: userId,
        name: input.name.trim(),
        db_type: dbType,
        host: input.host,
        port: input.port,
        database_name: input.database_name,
        username: input.username,
        password: input.password,
        schema_name: input.schema_name
    };

    try {
        return createProfile(profileInput);
    } catch (error) {
        if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
            throw new ProfileError('A profile with this name already exists', 409);
        }
        throw error;
    }
}

/**
 * Get all profiles for a user
 */
export function getUserProfiles(userId: number): Profile[] {
    return getProfilesByUserId(userId);
}

/**
 * Get a single profile by ID (verifying ownership)
 */
export function getUserProfile(profileId: number, userId: number): Profile {
    const profile = getProfileByIdAndUser(profileId, userId);
    if (!profile) {
        throw new ProfileError('Profile not found', 404);
    }
    return profile;
}

/**
 * Update a profile
 */
export function updateUserProfile(profileId: number, userId: number, input: Partial<ProfileInput>): Profile {
    // Verify profile exists and belongs to user
    const existing = getProfileByIdAndUser(profileId, userId);
    if (!existing) {
        throw new ProfileError('Profile not found', 404);
    }

    const updateInput: UpdateProfileInput = {};

    if (input.name !== undefined) {
        if (input.name.trim().length === 0) {
            throw new ProfileError('Profile name cannot be empty', 400);
        }
        updateInput.name = input.name.trim();
    }
    if (input.db_type !== undefined) {
        updateInput.db_type = validateDbType(input.db_type);
    }
    if (input.host !== undefined) updateInput.host = input.host;
    if (input.port !== undefined) {
        if (input.port < 1 || input.port > 65535) {
            throw new ProfileError('Port must be between 1 and 65535', 400);
        }
        updateInput.port = input.port;
    }
    if (input.database_name !== undefined) updateInput.database_name = input.database_name;
    if (input.username !== undefined) updateInput.username = input.username;
    if (input.password !== undefined) updateInput.password = input.password;
    if (input.schema_name !== undefined) updateInput.schema_name = input.schema_name;

    const updated = updateProfileDb(profileId, userId, updateInput);
    if (!updated) {
        throw new ProfileError('Failed to update profile', 500);
    }
    return updated;
}

/**
 * Delete a profile
 */
export function deleteUserProfile(profileId: number, userId: number): void {
    const success = deleteProfileDb(profileId, userId);
    if (!success) {
        throw new ProfileError('Profile not found', 404);
    }
}

/**
 * Set a profile as the default for a user
 */
export function setUserDefaultProfile(profileId: number, userId: number): Profile {
    const profile = getProfileByIdAndUser(profileId, userId);
    if (!profile) {
        throw new ProfileError('Profile not found', 404);
    }

    const updated = setDefaultProfileDb(profileId, userId);
    if (!updated) {
        throw new ProfileError('Failed to set default profile', 500);
    }
    return updated;
}

/**
 * Get the default profile for a user
 */
export function getUserDefaultProfile(userId: number): Profile | undefined {
    return getDefaultProfileDb(userId);
}

/**
 * Test a profile's database connection
 */
export async function testProfileConnection(profileId: number, userId: number): Promise<{ success: boolean; message: string }> {
    const profile = getProfileByIdAndUser(profileId, userId);
    if (!profile) {
        throw new ProfileError('Profile not found', 404);
    }

    const connection = profileToConnection(profile);
    return connectionManager.testConnection(connection);
}

/**
 * Test a database connection without saving (for form validation)
 */
export async function testConnection(input: ProfileInput): Promise<{ success: boolean; message: string }> {
    const dbType = validateDbType(input.db_type);
    
    const connection: DatabaseConnection = {
        databaseType: dbType,
        host: input.host,
        port: input.port,
        database: input.database_name,
        username: input.username,
        password: input.password,
        schema: input.schema_name
    };

    return connectionManager.testConnection(connection);
}
