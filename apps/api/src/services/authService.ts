import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import {
    createUser,
    findUserByEmail,
    findUserByUsername,
    findUserById,
    User,
    CreateUserInput
} from '../db/authDatabase';

/**
 * Authentication Service
 * Handles user registration, login, and token management
 */

const JWT_SECRET = process.env.JWT_SECRET || 'quartz-control-center-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SALT_ROUNDS = 10;

export interface RegisterInput {
    username: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface AuthResponse {
    user: {
        id: number;
        username: string;
        email: string;
    };
    token: string;
}

export interface JwtPayload {
    userId: number;
    email: string;
    username: string;
}

export class AuthError extends Error {
    constructor(
        message: string,
        public statusCode: number = 400
    ) {
        super(message);
        this.name = 'AuthError';
    }
}

/**
 * Register a new user
 */
export async function register(input: RegisterInput): Promise<AuthResponse> {
    const { username, email, password } = input;

    // Validate input
    if (!username || username.length < 3) {
        throw new AuthError('Username must be at least 3 characters', 400);
    }
    if (!email || !email.includes('@')) {
        throw new AuthError('Invalid email address', 400);
    }
    if (!password || password.length < 6) {
        throw new AuthError('Password must be at least 6 characters', 400);
    }

    // Check if user already exists
    const existingEmail = findUserByEmail(email);
    if (existingEmail) {
        throw new AuthError('Email already registered', 409);
    }

    const existingUsername = findUserByUsername(username);
    if (existingUsername) {
        throw new AuthError('Username already taken', 409);
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Create user
    const userInput: CreateUserInput = {
        username,
        email,
        password_hash
    };

    const user = createUser(userInput);

    // Generate token
    const token = generateToken(user);

    return {
        user: {
            id: user.id,
            username: user.username,
            email: user.email
        },
        token
    };
}

/**
 * Login user with email and password
 */
export async function login(input: LoginInput): Promise<AuthResponse> {
    const { email, password } = input;

    // Validate input
    if (!email || !password) {
        throw new AuthError('Email and password are required', 400);
    }

    // Find user by email
    const user = findUserByEmail(email);
    if (!user) {
        throw new AuthError('Invalid email or password', 401);
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
        throw new AuthError('Invalid email or password', 401);
    }

    // Generate token
    const token = generateToken(user);

    return {
        user: {
            id: user.id,
            username: user.username,
            email: user.email
        },
        token
    };
}

/**
 * Verify JWT token and return payload
 */
export function verifyToken(token: string): JwtPayload {
    try {
        const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
        return payload;
    } catch {
        throw new AuthError('Invalid or expired token', 401);
    }
}

/**
 * Get user by ID (excludes password hash)
 */
export function getUserById(id: number) {
    return findUserById(id);
}

/**
 * Generate JWT token for user
 */
function generateToken(user: User): string {
    const payload: JwtPayload = {
        userId: user.id,
        email: user.email,
        username: user.username
    };

    const options: SignOptions = {
        expiresIn: '7d'
    };
    return jwt.sign(payload, JWT_SECRET, options);
}
