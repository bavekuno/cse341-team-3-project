import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('authentication routes', () => {
    test('registers a customer account without returning its password hash', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                displayName: 'Test User',
                username: 'testuser',
                email: 'test@example.com',
                password: 'strong-password-123',
                role: 'admin'
            });

        expect(response.status).toBe(201);
        expect(response.body.user).toMatchObject({
            displayName: 'Test User',
            username: 'testuser',
            email: 'test@example.com',
            role: 'customer'
        });
        expect(response.body.user).not.toHaveProperty('passwordHash');

        const storedUser = await getDb().collection('users').findOne({ username: 'testuser' });
        expect(storedUser.passwordHash).not.toBe('strong-password-123');
    });

    test('rejects invalid registration input', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                displayName: 'X',
                username: '!',
                email: 'not-an-email',
                password: 'short'
            });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_input');
    });

    test('returns conflict for duplicate username or email', async () => {
        const account = {
            displayName: 'Test User',
            username: 'testuser',
            email: 'test@example.com',
            password: 'strong-password-123'
        };

        await request(app).post('/api/auth/register').send(account);

        const response = await request(app)
            .post('/api/auth/register')
            .send({ ...account, email: 'another@example.com' });

        expect(response.status).toBe(409);
    });

    test('logs in, returns current user, and logs out', async () => {
        const agent = request.agent(app);

        await agent.post('/api/auth/register').send({
            displayName: 'Test User',
            username: 'testuser',
            email: 'test@example.com',
            password: 'strong-password-123'
        });

        const login = await agent.post('/api/auth/login').send({
            usernameOrEmail: 'testuser',
            password: 'strong-password-123'
        });

        expect(login.status).toBe(200);
        expect(login.body.user).not.toHaveProperty('passwordHash');

        const currentUser = await agent.get('/api/auth/me');
        expect(currentUser.status).toBe(200);
        expect(currentUser.body.user).toMatchObject({
            username: 'testuser',
            role: 'customer'
        });

        const logout = await agent.post('/api/auth/logout');
        expect(logout.status).toBe(204);

        const afterLogout = await agent.get('/api/auth/me');
        expect(afterLogout.status).toBe(401);
    });

    test('returns the same generic response for invalid credentials', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({ usernameOrEmail: 'missing-user', password: 'wrong-password' });

        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe('invalid_credentials');
    });

    test('requires authentication for API current user and logout endpoints', async () => {
        const currentUser = await request(app).get('/api/auth/me');
        const logout = await request(app).post('/api/auth/logout');

        expect(currentUser.status).toBe(401);
        expect(currentUser.headers['content-type']).toContain('application/json');
        expect(logout.status).toBe(401);
    });

    test('registration form redirects to login after creating an account', async () => {
        const response = await request(app)
            .post('/register')
            .type('form')
            .send({
                displayName: 'Test User',
                username: 'testuser',
                email: 'test@example.com',
                password: 'strong-password-123'
            });

        expect(response.status).toBe(302);
        expect(response.headers.location).toBe('/login?registered=1');
    });

    test('rejects an unsafe login returnTo target', async () => {
        const agent = request.agent(app);

        await agent.post('/api/auth/register').send({
            displayName: 'Test User',
            username: 'testuser',
            email: 'test@example.com',
            password: 'strong-password-123'
        });

        const response = await agent
            .post('/login')
            .type('form')
            .send({
                usernameOrEmail: 'testuser',
                password: 'strong-password-123',
                returnTo: 'https://example.com'
            });

        expect(response.status).toBe(302);
        expect(response.headers.location).toBe('/');
    });
});