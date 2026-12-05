//src/models/trains.js
import train from './schemas/trains.js';

export async function getTrainById(id) {
    return train.findOne({ id }).lean();
}

export async function getAllTrains() {
    return train.find({}).lean();
}

export async function queryTrainsPaginated({ page, limit }) {
    const skip = (page - 1) * limit;
    const [data, totalItems] = await Promise.all([
        train.find({}).sort({ name: 1, id: 1 }).skip(skip).limit(limit).lean(),
        train.countDocuments({}),
    ]);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
    return { data, totalItems, totalPages };
}
