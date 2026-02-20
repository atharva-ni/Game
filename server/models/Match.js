const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
    players: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        username: String,
        status: { type: String, enum: ['won', 'lost', 'draw'], default: 'lost' },
        score: { type: Number, default: 0 }
    }],
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem' },
    startTime: { type: Date, default: Date.now },
    endTime: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Match', matchSchema);
