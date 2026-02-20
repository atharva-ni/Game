const express = require('express');
const router = express.Router();
const Problem = require('../models/Problem');

// Get random problem
router.get('/random', async (req, res) => {
    try {
        const count = await Problem.countDocuments();
        const random = Math.floor(Math.random() * count);
        const problem = await Problem.findOne().skip(random).select('-testCases');
        if (!problem) return res.status(404).json({ message: 'No problems found' });
        res.json(problem);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Create problem (Internal/Seed)
router.post('/', async (req, res) => {
    try {
        const problem = new Problem(req.body);
        await problem.save();
        res.status(201).json(problem);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;
