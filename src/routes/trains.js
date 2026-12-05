import { getDb } from '../db/connect.js';
import { getAllTrains } from '../controllers/trains.js';

const trainsPage = (req, res) => {
    res.render('trains', { title: 'Trains' });
};

const trainsApi = async (req, res, next) => {
    try {
        return await getAllTrains(req, res);
    } catch (error) {
        return next(error);
    }
};

export { trainsApi, trainsPage };
