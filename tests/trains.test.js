import { describe, expect, test } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { getDb } from '../src/db/connect.js';

describe('GET /api/trains (pagination)', () => {
    test('returns a successful paginated JSON response with defaults', async () => {
        const response = await request(app).get('/api/trains');

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toContain('application/json');
        expect(response.body).toHaveProperty('data');
        expect(response.body).toHaveProperty('pagination');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.pagination).toMatchObject({
            currentPage: 1,
            limit: 10,
        });
    });

    test('returns the trains from starter data on first page (default limit 10)', async () => {
        const response = await request(app).get('/api/trains');

        expect(response.status).toBe(200);
        expect(response.body.data.length).toBeLessThanOrEqual(10);
        expect(response.body.pagination.currentPage).toBe(1);
        expect(response.body.pagination.limit).toBe(10);
        expect(response.body.pagination.totalItems).toBeGreaterThanOrEqual(4);
        expect(response.body.pagination.totalPages).toBeGreaterThanOrEqual(1);
    });

    test('supports custom page and limit values', async () => {
        const response = await request(app).get('/api/trains?page=1&limit=2');

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(2);
        expect(response.body.pagination).toMatchObject({
            currentPage: 1,
            limit: 2,
            hasPreviousPage: false,
        });
        expect(response.body.pagination.totalPages).toBeGreaterThanOrEqual(2);
    });

    test('returns correct next page of records with deterministic ordering', async () => {
        const first = await request(app).get('/api/trains?page=1&limit=2');
        const second = await request(app).get('/api/trains?page=2&limit=2');

        expect(first.status).toBe(200);
        expect(second.status).toBe(200);
        expect(first.body.data[0].id).not.toBe(second.body.data[0]?.id);

        const allNames = [...first.body.data, ...second.body.data].map((t) => t.name);
        const sorted = [...allNames].sort((a, b) => String(a).localeCompare(String(b)));
        expect(allNames).toEqual(sorted);
    });

    test('first page has no previous page; final page has no next page', async () => {
        const page1 = await request(app).get('/api/trains?page=1&limit=2');
        expect(page1.status).toBe(200);
        expect(page1.body.pagination.hasPreviousPage).toBe(false);
        if (page1.body.pagination.totalPages === 1) {
            expect(page1.body.pagination.hasNextPage).toBe(false);
        } else {
            expect(page1.body.pagination.hasNextPage).toBe(true);
        }

        const lastPage = page1.body.pagination.totalPages;
        const last = await request(app).get(`/api/trains?page=${lastPage}&limit=2`);
        expect(last.status).toBe(200);
        expect(last.body.pagination.hasNextPage).toBe(false);
        if (lastPage > 1) {
            expect(last.body.pagination.hasPreviousPage).toBe(true);
        }
    });

    test('returns empty data array for a valid page beyond available results', async () => {
        const response = await request(app).get('/api/trains?page=999&limit=10');

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body.pagination.currentPage).toBe(999);
        expect(response.body.pagination.hasNextPage).toBe(false);
    });

    test('rejects invalid page values with 400', async () => {
        const zero = await request(app).get('/api/trains?page=0');
        expect(zero.status).toBe(400);

        const negative = await request(app).get('/api/trains?page=-1');
        expect(negative.status).toBe(400);

        const float = await request(app).get('/api/trains?page=1.5');
        expect(float.status).toBe(400);
    });

    test('rejects invalid limit values with 400', async () => {
        const zero = await request(app).get('/api/trains?limit=0');
        expect(zero.status).toBe(400);

        const tooHigh = await request(app).get('/api/trains?limit=51');
        expect(tooHigh.status).toBe(400);

        const negative = await request(app).get('/api/trains?limit=-5');
        expect(negative.status).toBe(400);
    });

    test('returns a train added to the test database and respects pagination count', async () => {
        await getDb().collection('trains').insertOne({
            id: 'test-express',
            name: 'Test Express',
            operator: 'Test Railway',
        });

        const response = await request(app).get('/api/trains?page=1&limit=50');
        expect(response.status).toBe(200);
        const ids = response.body.data.map((t) => t.id);
        expect(ids).toContain('test-express');
    });
});
