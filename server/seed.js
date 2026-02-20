const mongoose = require('mongoose');
const Problem = require('./models/Problem');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error(err));

const problems = [
    {
        title: "Two Sum",
        slug: "two-sum",
        description: "# Two Sum\n\nGiven an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have **exactly one solution**, and you may not use the same element twice.\n\nYou can return the answer in any order.\n\n### Example 1:\n\n```\nInput: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: Because nums[0] + nums[1] == 9, we return [0, 1].\n```\n",
        difficulty: "Easy",
        inputFormat: "First line: n (size of array)\\nSecond line: array elements\\nThird line: target",
        outputFormat: "Two integers representing indices",
        sampleInput: "4\n2 7 11 15\n9",
        sampleOutput: "0 1",
        testCases: [
            { input: "4\n2 7 11 15\n9", output: "0 1", isHidden: false },
            { input: "3\n3 2 4\n6", output: "1 2", isHidden: true },
            { input: "2\n3 3\n6", output: "0 1", isHidden: true }
        ]
    }
];

const User = require('./models/User');
const bcrypt = require('bcryptjs');

const seed = async () => {
    await Problem.deleteMany({});
    await Problem.insertMany(problems);
    console.log('Problems seeded');

    await User.deleteMany({});
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = new User({
        username: 'testuser',
        email: 'test@example.com',
        password: hashedPassword,
        rating: 1200,
        wins: 0,
        losses: 0
    });
    await user.save();
    console.log('Test user seeded: test@example.com / password123');

    mongoose.connection.close();
};

seed();
