import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

const insertTrips = async () => {
    const trips = getDb().collection('trips');
    await trips.deleteMany({});
    return trips.insertMany(Array.from({ length: 12 }, (_, index) => ({
        id: `trip-${String(index + 1).padStart(2, '0')}`,
        name: `Trip ${String(index + 1).padStart(2, '0')}`,
        description: index === 0
            ? 'Special Alpine scenery'
            : 'Scenic rail journey',
        region: index < 6 ? 'central' : 'northern',
        bestSeason: index % 2 === 0 ? 'summer' : 'winter'
    })));
};

describe('GET /api/trips', () => {
    test('returns 10 trips by default and supports paging', async () => {
        await insertTrips();

        const first = await request(app).get('/api/trips');
        expect(first.status).toBe(200);
        expect(first.body).toMatchObject({ page: 1, limit: 10, total: 12, totalPages: 2 });
        expect(first.body.data).toHaveLength(10);
        expect(first.body.filterOptions).toEqual({
            regions: ['central', 'northern'],
            seasons: ['summer', 'winter']
        });

        const second = await request(app).get('/api/trips?page=2');
        expect(second.status).toBe(200);
        expect(second.body).toMatchObject({ page: 2, limit: 10, total: 12, totalPages: 2 });
        expect(second.body.data.map((trip) => trip.id)).toEqual(['trip-11', 'trip-12']);
    });

    test('filters trips by region and season before paging', async () => {
        await insertTrips();

        const regionResponse = await request(app).get('/api/trips?region=central');
        expect(regionResponse.status).toBe(200);
        expect(regionResponse.body.data.map((trip) => trip.id)).toEqual([
            'trip-01', 'trip-02', 'trip-03', 'trip-04', 'trip-05', 'trip-06'
        ]);
        expect(regionResponse.body).toMatchObject({
            page: 1,
            limit: 10,
            total: 6,
            totalPages: 1,
            filters: { region: 'central', season: null }
        });

        const seasonResponse = await request(app).get('/api/trips?season=summer');
        expect(seasonResponse.status).toBe(200);
        expect(seasonResponse.body.data.map((trip) => trip.id)).toEqual([
            'trip-01', 'trip-03', 'trip-05', 'trip-07', 'trip-09', 'trip-11'
        ]);
        expect(seasonResponse.body).toMatchObject({
            page: 1,
            limit: 10,
            total: 6,
            totalPages: 1,
            filters: { region: null, season: 'summer' }
        });

        const response = await request(app).get('/api/trips?region=central&season=summer');

        expect(response.status).toBe(200);
        expect(response.body.data.map((trip) => trip.id)).toEqual([
            'trip-01', 'trip-03', 'trip-05'
        ]);
        expect(response.body).toMatchObject({
            page: 1,
            limit: 10,
            total: 3,
            totalPages: 1,
            filters: { region: 'central', season: 'summer' }
        });
    });

    test('searches names and descriptions case-insensitively and combines with filters', async () => {
        await insertTrips();

        const descResponse = await request(app).get('/api/trips?q=alpine');
        expect(descResponse.status).toBe(200);
        expect(descResponse.body.data.map((trip) => trip.id)).toEqual(['trip-01']);
        expect(descResponse.body).toMatchObject({
            page: 1,
            limit: 10,
            total: 1,
            totalPages: 1,
            filters: { region: null, season: null, q: 'alpine' }
        });

        const combinedResponse = await request(app).get('/api/trips?q=trip&region=northern&season=winter');
        expect(combinedResponse.status).toBe(200);
        expect(combinedResponse.body.data.map((trip) => trip.id)).toEqual([
            'trip-08', 'trip-10', 'trip-12'
        ]);
        expect(combinedResponse.body).toMatchObject({
            page: 1,
            limit: 10,
            total: 3,
            totalPages: 1,
            filters: { region: 'northern', season: 'winter', q: 'trip' }
        });
    });

    test('returns an empty result and zero pagination metadata when no keyword matches', async () => {
        await insertTrips();

        const response = await request(app).get('/api/trips?q=nonexistent-keyword');
        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body).toMatchObject({
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0,
            filters: { region: null, season: null, q: 'nonexistent-keyword' }
        });
    });

    test('treats keyword regex characters literally', async () => {
        await insertTrips();

        const response = await request(app).get('/api/trips?q=.*');
        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body).toMatchObject({
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0
        });
    });

    test('paginates keyword search results', async () => {
        await insertTrips();

        const response = await request(app).get('/api/trips?q=scenic&page=2&limit=5');
        expect(response.status).toBe(200);
        expect(response.body.data.map((trip) => trip.id)).toEqual([
            'trip-07', 'trip-08', 'trip-09', 'trip-10', 'trip-11'
        ]);
        expect(response.body).toMatchObject({
            page: 2,
            limit: 5,
            total: 11,
            totalPages: 3
        });
    });

    test.each([
        '/api/trips?page=0',
        '/api/trips?page=-1',
        '/api/trips?page=abc',
        '/api/trips?limit=0',
        '/api/trips?limit=-5',
        '/api/trips?limit=abc',
        '/api/trips?limit=101',
        '/api/trips?region=invalid',
        '/api/trips?season=invalid'
    ])(
        'rejects invalid query parameters: %s',
        async (query) => {
            const response = await request(app).get(query);
            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        }
    );
});
