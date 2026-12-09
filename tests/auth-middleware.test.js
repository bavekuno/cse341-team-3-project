import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';
import Role from '../src/models/schemas/roles.js';
import User from '../src/models/schemas/users.js';
import bcrypt from 'bcryptjs';


describe('authentication and authorization middleware', () => {
    test('redirects signed-out visitors from admin to login', async () => {
        const response = await request(app).get('/admin');

        expect(response.status).toBe(302);
        expect(response.headers.location).toContain('/login?returnTo=');
    });

    test('returns JSON 401 for signed-out API authorization', async () => {
        const response = await request(app).get('/api/auth/me');

        expect(response.status).toBe(401);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body.error.code).toBe('unauthenticated');
    });

    test('redirects a customer away from the admin dashboard', async () => {
        const agent = request.agent(app);

        await agent.post('/api/auth/register').send({
            displayName: 'Customer User',
            username: 'customer',
            email: 'customer@example.com',
            password: 'strong-password-123'
        });

        await agent.post('/api/auth/login').send({
            usernameOrEmail: 'customer',
            password: 'strong-password-123'
        });

        const response = await agent.get('/admin');

        expect(response.status).toBe(302);
        expect(response.headers.location).toBe('/403');

        const forbidden = await agent.get('/403');
        expect(forbidden.status).toBe(403);
    });

    test('allows an admin to see the dashboard', async () => {
        const role = await Role.findOne({ name: 'admin' });
        const passwordHash = await bcrypt.hash('strong-password-123', 12);

        await User.create({
            displayName: 'Admin User',
            username: 'adminuser',
            email: 'admin@example.com',
            passwordHash,
            role: role._id
        });

        const agent = request.agent(app);

        await agent.post('/api/auth/login').send({
            usernameOrEmail: 'adminuser',
            password: 'strong-password-123'
        });

        const response = await agent.get('/admin');

        expect(response.status).toBe(200);
        expect(response.text).toContain('Welcome to the Admin Dashboard');
    });

    test('role seeding is idempotent and preserves users', async () => {
        await getDb().collection('users').insertOne({
            displayName: 'Preserved User',
            username: 'preserved',
            email: 'preserved@example.com',
            passwordHash: 'test-hash',
            role: (await getDb().collection('roles').findOne({ name: 'customer' }))._id
        });

        const { initializeDatabase } = await import('../src/db/initialize.js');
        await initializeDatabase(getDb());
        await initializeDatabase(getDb());

        expect(await getDb().collection('roles').countDocuments({ name: 'customer' })).toBe(1);
        expect(await getDb().collection('roles').countDocuments({ name: 'admin' })).toBe(1);
        expect(await getDb().collection('users').countDocuments({ username: 'preserved' })).toBe(1);
    });
});