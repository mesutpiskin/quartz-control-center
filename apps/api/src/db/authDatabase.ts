import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

/**
 * Embedded SQLite database for authentication and profile management.
 * Stores user accounts and Quartz database connection profiles.
 */

// Data directory for persistent storage
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'auth.db');

// Initialize database
const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent access
db.pragma('journal_mode = WAL');

/**
 * Initialize database schema
 */
function initializeSchema(): void {
    // Users table
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Database connection profiles table
    db.exec(`
        CREATE TABLE IF NOT EXISTS profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            db_type TEXT NOT NULL,
            host TEXT NOT NULL,
            port INTEGER NOT NULL,
            database_name TEXT NOT NULL,
            username TEXT NOT NULL,
            password TEXT NOT NULL,
            schema_name TEXT,
            is_default INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE(user_id, name)
        )
    `);

    // Create indexes
    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `);

    console.log('📦 Auth database initialized at:', DB_PATH);
}

// Initialize schema on import
initializeSchema();

// ============== User Operations ==============

export interface User {
    id: number;
    username: string;
    email: string;
    password_hash: string;
    created_at: string;
    updated_at: string;
}

export interface CreateUserInput {
    username: string;
    email: string;
    password_hash: string;
}

const insertUserStmt = db.prepare(`
    INSERT INTO users (username, email, password_hash)
    VALUES (@username, @email, @password_hash)
`);

const findUserByEmailStmt = db.prepare(`
    SELECT * FROM users WHERE email = ?
`);

const findUserByIdStmt = db.prepare(`
    SELECT id, username, email, created_at, updated_at FROM users WHERE id = ?
`);

const findUserByUsernameStmt = db.prepare(`
    SELECT * FROM users WHERE username = ?
`);

export function createUser(input: CreateUserInput): User {
    const result = insertUserStmt.run(input);
    return findUserByIdStmt.get(result.lastInsertRowid) as User;
}

export function findUserByEmail(email: string): User | undefined {
    return findUserByEmailStmt.get(email) as User | undefined;
}

export function findUserById(id: number): Omit<User, 'password_hash'> | undefined {
    return findUserByIdStmt.get(id) as Omit<User, 'password_hash'> | undefined;
}

export function findUserByUsername(username: string): User | undefined {
    return findUserByUsernameStmt.get(username) as User | undefined;
}

// ============== Profile Operations ==============

export interface Profile {
    id: number;
    user_id: number;
    name: string;
    db_type: string;
    host: string;
    port: number;
    database_name: string;
    username: string;
    password: string;
    schema_name: string | null;
    is_default: number;
    created_at: string;
    updated_at: string;
}

export interface CreateProfileInput {
    user_id: number;
    name: string;
    db_type: string;
    host: string;
    port: number;
    database_name: string;
    username: string;
    password: string;
    schema_name?: string;
}

export interface UpdateProfileInput {
    name?: string;
    db_type?: string;
    host?: string;
    port?: number;
    database_name?: string;
    username?: string;
    password?: string;
    schema_name?: string;
}

const insertProfileStmt = db.prepare(`
    INSERT INTO profiles (user_id, name, db_type, host, port, database_name, username, password, schema_name)
    VALUES (@user_id, @name, @db_type, @host, @port, @database_name, @username, @password, @schema_name)
`);

const findProfilesByUserIdStmt = db.prepare(`
    SELECT * FROM profiles WHERE user_id = ? ORDER BY is_default DESC, name ASC
`);

const findProfileByIdStmt = db.prepare(`
    SELECT * FROM profiles WHERE id = ?
`);

const findProfileByIdAndUserStmt = db.prepare(`
    SELECT * FROM profiles WHERE id = ? AND user_id = ?
`);

const deleteProfileStmt = db.prepare(`
    DELETE FROM profiles WHERE id = ? AND user_id = ?
`);

const clearDefaultProfilesStmt = db.prepare(`
    UPDATE profiles SET is_default = 0 WHERE user_id = ?
`);

const setDefaultProfileStmt = db.prepare(`
    UPDATE profiles SET is_default = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?
`);

const getDefaultProfileStmt = db.prepare(`
    SELECT * FROM profiles WHERE user_id = ? AND is_default = 1
`);

export function createProfile(input: CreateProfileInput): Profile {
    const params = {
        ...input,
        schema_name: input.schema_name || null
    };
    const result = insertProfileStmt.run(params);
    return findProfileByIdStmt.get(result.lastInsertRowid) as Profile;
}

export function getProfilesByUserId(userId: number): Profile[] {
    return findProfilesByUserIdStmt.all(userId) as Profile[];
}

export function getProfileById(profileId: number): Profile | undefined {
    return findProfileByIdStmt.get(profileId) as Profile | undefined;
}

export function getProfileByIdAndUser(profileId: number, userId: number): Profile | undefined {
    return findProfileByIdAndUserStmt.get(profileId, userId) as Profile | undefined;
}

export function updateProfile(profileId: number, userId: number, input: UpdateProfileInput): Profile | undefined {
    const profile = getProfileByIdAndUser(profileId, userId);
    if (!profile) return undefined;

    const updates: string[] = [];
    const params: Record<string, unknown> = { id: profileId, user_id: userId };

    for (const [key, value] of Object.entries(input)) {
        if (value !== undefined) {
            const dbKey = key === 'database_name' ? 'database_name' : key;
            updates.push(`${dbKey} = @${key}`);
            params[key] = value;
        }
    }

    if (updates.length === 0) return profile;

    updates.push('updated_at = CURRENT_TIMESTAMP');

    const sql = `UPDATE profiles SET ${updates.join(', ')} WHERE id = @id AND user_id = @user_id`;
    db.prepare(sql).run(params);

    return getProfileByIdAndUser(profileId, userId);
}

export function deleteProfile(profileId: number, userId: number): boolean {
    const result = deleteProfileStmt.run(profileId, userId);
    return result.changes > 0;
}

export function setDefaultProfile(profileId: number, userId: number): Profile | undefined {
    // Clear all default flags for this user
    clearDefaultProfilesStmt.run(userId);
    // Set the new default
    setDefaultProfileStmt.run(profileId, userId);
    return getProfileByIdAndUser(profileId, userId);
}

export function getDefaultProfile(userId: number): Profile | undefined {
    return getDefaultProfileStmt.get(userId) as Profile | undefined;
}
