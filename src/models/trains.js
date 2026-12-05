//src/models/trains.js
import train from './schemas/trains.js';

export async function getTrainById(id) {
    return train.findOne({ id }).lean();
}

export async function getAllTrains() {
    return train.find({}).lean();
}

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function queryTrainsPaginated({ page, limit, search, sortBy, order }) {
    const filter = {};
    if (search) {
        const safe = escapeRegExp(search);
        const regex = new RegExp(safe, 'i');
        filter.$or = [{ name: regex }, { operator: regex }, { type: regex }, { description: regex }];
    }

    const sort = {};
    if (sortBy === 'type') {
        sort.type = order === 'desc' ? -1 : 1;
    } else if (sortBy === 'maxSpeedKmh') {
        sort.maxSpeedKmh = order === 'desc' ? -1 : 1;
    } else if (sortBy === 'capacity') {
        sort.capacity = order === 'desc' ? -1 : 1;
    } else {
        sort.name = order === 'desc' ? -1 : 1;
    }
    sort.id = 1;

    const skip = (page - 1) * limit;
    const [data, totalItems] = await Promise.all([
        train.find(filter).sort(sort).skip(skip).limit(limit).lean(),
        train.countDocuments(filter),
    ]);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
    return { data, totalItems, totalPages };
}
