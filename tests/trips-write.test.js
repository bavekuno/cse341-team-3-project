import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';
import { createAgent } from './helpers.js';

const trips = () => getDb().collection('trips');

const tripData = {
    id: 'test-trip',
    name: 'Test Scenic Express',
    description: 'A test journey through the mountains.',
    region: 'central',
    startStation: 'nagoya',
    endStation: 'toyama',
    duration: '2 hours',
    distance: 42,
    highlights: ['Mountain views'],
    bestSeason: 'summer',
    operatingMonths: [6, 7, 8],
    imageUrl: '/images/routes/test-trip.png'
};

describe('POST /api/trips', () => {
    test('allows an admin to create a trip and persists it', async () => {
        const admin = await createAgent('admin', 'trip-admin@example.com');
        const response = await admin.post('/api/trips').send(tripData);

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject(tripData);
        expect(await trips().findOne({ id: tripData.id })).toMatchObject(tripData);
    });
});

describe('PUT /api/trips/:id', () => {
    test('allows an admin to update a trip and persists the changes', async () => {
        const admin = await createAgent('admin', 'trip-update-admin@example.com');
        const changes = { name: 'Updated Alpine Express', distance: 195 };
        const response = await admin.put('/api/trips/alpine-panorama').send(changes);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ id: 'alpine-panorama', ...changes });
        expect(await trips().findOne({ id: 'alpine-panorama' })).toMatchObject({
            id: 'alpine-panorama',
            name: changes.name,
            distance: changes.distance,
            region: 'central'
        });
    });
});

describe('DELETE /api/trips/:id', () => {
    test('allows an admin to delete a trip', async () => {
        const admin = await createAgent('admin', 'trip-delete-admin@example.com');
        const response = await admin.delete('/api/trips/alpine-panorama');

        expect(response.status).toBe(204);
        expect(response.text).toBe('');
        expect(await trips().findOne({ id: 'alpine-panorama' })).toBeNull();
        expect(await trips().countDocuments()).toBe(5);
    });
});

describe('trip write authorization', () => {
    test('requires an admin for create, update, and delete', async () => {
        const user = await createAgent('customer', 'trip-user@example.com');

        const createResponse = await user.post('/api/trips').send(tripData);
        expect(createResponse.status).toBe(403);

        const updateResponse = await user
            .put('/api/trips/alpine-panorama')
            .send({ name: 'Unauthorized Update' });
        expect(updateResponse.status).toBe(403);

        const deleteResponse = await user.delete('/api/trips/alpine-panorama');
        expect(deleteResponse.status).toBe(403);
    });

    test('requires authentication for create, update, and delete', async () => {
        const createResponse = await request(app).post('/api/trips').send(tripData);
        expect(createResponse.status).toBe(401);

        const updateResponse = await request(app)
            .put('/api/trips/alpine-panorama')
            .send({ name: 'Unauthenticated Update' });
        expect(updateResponse.status).toBe(401);

        const deleteResponse = await request(app).delete('/api/trips/alpine-panorama');
        expect(deleteResponse.status).toBe(401);
    });
});