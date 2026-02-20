const { v4: uuidv4 } = require('uuid');
const Problem = require('../models/Problem');
const { runCode } = require('../execution/runner');

// Store active players and rooms
let waitingPlayer = null;
const rooms = new Map(); // roomId -> { player1, player2, problem, startTime, scores }

module.exports = (io) => {
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.id}`);

        socket.on('joinQueue', async (userData) => {
            socket.userData = userData;

            if (waitingPlayer) {
                // Match found
                const roomId = uuidv4();
                const player1 = waitingPlayer;
                const player2 = socket;

                await startMatch(roomId, player1, player2);
            } else {
                waitingPlayer = socket;
                console.log(`User waiting: ${socket.id}`);
            }
        });

        socket.on('createPrivateRoom', (userData) => {
            socket.userData = userData;
            // Generate a short 6-char ID
            const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();

            rooms.set(roomId, {
                id: roomId,
                status: 'waiting',
                player1: socket,
                createdAt: Date.now()
            });

            socket.join(roomId);
            socket.emit('privateRoomCreated', { roomId });
            console.log(`Private room created: ${roomId} by ${userData.username}`);
        });

        socket.on('joinPrivateRoom', async ({ roomId, userData }) => {
            const room = rooms.get(roomId);
            if (!room || room.status !== 'waiting') {
                return socket.emit('error', { message: 'Room not found or game already started' });
            }

            socket.userData = userData;
            const player1 = room.player1;
            const player2 = socket;

            // Clean up room state before starting match
            room.status = 'playing'; // prevent others from joining

            await startMatch(roomId, player1, player2);
        });

        const startMatch = async (roomId, player1, player2) => {
            // Get Random Problem
            const count = await Problem.countDocuments();
            const random = Math.floor(Math.random() * count);
            const problem = await Problem.findOne().skip(random);

            // Initialize Room (overwrite any waiting state)
            rooms.set(roomId, {
                id: roomId,
                player1: { id: player1.id, username: player1.userData.username, score: 0 },
                player2: { id: player2.id, username: player2.userData.username, score: 0 },
                problem,
                startTime: Date.now(),
                endTime: Date.now() + (20 * 60 * 1000) // Fixed 20 mins match duration
            });

            // Notify players
            player1.join(roomId);
            player2.join(roomId);

            const matchData = {
                roomId,
                problem,
                opponent: player2.userData,
                endTime: rooms.get(roomId).endTime
            };

            io.to(roomId).emit('matchFound', matchData);

            // Specific opponent info (mirroring structure for consistency if needed, but matchFound handles main data)
            player1.emit('opponentData', { ...player2.userData, endTime: rooms.get(roomId).endTime });
            player2.emit('opponentData', { ...player1.userData, endTime: rooms.get(roomId).endTime });

            if (waitingPlayer === player1) waitingPlayer = null;
            if (waitingPlayer === player2) waitingPlayer = null;

            console.log(`Match started: ${roomId}`);
        };

        socket.on('submitCode', async ({ roomId, code, language }) => {
            const room = rooms.get(roomId);
            if (!room) return;

            // Check if game is still active
            if (Date.now() > room.endTime) {
                return socket.emit('submissionResult', { status: 'Time Limit Exceeded', output: 'Match ended.' });
            }

            try {
                let allPassed = true;
                let finalOutput = '';

                // Run against all test cases
                for (const testCase of room.problem.testCases) {
                    const result = await runCode(
                        language,
                        code,
                        testCase.input,
                        room.problem.timeLimit,
                        room.problem.memoryLimit
                    );

                    if (result.status !== 'Accepted') {
                        socket.emit('submissionResult', {
                            status: result.status,
                            output: result.output || result.error,
                            expected: testCase.output
                        });
                        allPassed = false;
                        break;
                    }

                    // Simple output comparison (trimming)
                    if (result.output !== testCase.output.trim()) {
                        socket.emit('submissionResult', {
                            status: 'Wrong Answer',
                            output: result.output,
                            expected: testCase.output
                        });
                        allPassed = false;
                        break;
                    }

                    finalOutput = result.output; // Keep last output for display
                }

                if (allPassed) {
                    socket.emit('submissionResult', {
                        status: 'Accepted',
                        output: finalOutput,
                        expected: 'All test cases passed'
                    });

                    // Broadcast win
                    const winner = socket.userData.username;
                    io.to(roomId).emit('gameEnded', { winner });

                    // Save Match History
                    try {
                        const Match = require('../models/Match');
                        const User = require('../models/User');

                        const player1 = room.player1;
                        const player2 = room.player2;

                        const winnerId = socket.userData.id === player1.id ? player1.id : player2.id;
                        const loserId = socket.userData.id === player1.id ? player2.id : player1.id;

                        const match = new Match({
                            players: [
                                { user: player1.id, username: player1.username, status: player1.id === winnerId ? 'won' : 'lost', score: player1.score },
                                { user: player2.id, username: player2.username, status: player2.id === winnerId ? 'won' : 'lost', score: player2.score }
                            ],
                            winner: winnerId,
                            problem: room.problem._id,
                            startTime: room.startTime,
                            endTime: Date.now()
                        });

                        await match.save();

                        // Update Users
                        await User.findByIdAndUpdate(winnerId, { $inc: { wins: 1 }, $push: { matches: match._id } });
                        await User.findByIdAndUpdate(loserId, { $inc: { losses: 1 }, $push: { matches: match._id } });

                        console.log(`Match ${match._id} saved.`);
                    } catch (err) {
                        console.error('Error saving match history:', err);
                    }

                    rooms.delete(roomId);
                } else {
                    socket.to(roomId).emit('opponentSubmission', { status: 'Failed' });
                }

            } catch (err) {
                console.error(err);
                socket.emit('submissionResult', { status: 'Error', output: 'Internal Server Error' });
            }
        });

        socket.on('leaveQueue', () => {
            if (waitingPlayer === socket) {
                waitingPlayer = null;
                console.log(`User left queue: ${socket.id}`);
            }

            // Also check if user was hosting a private room
            for (const [roomId, room] of rooms.entries()) {
                if (room.status === 'waiting' && room.player1 === socket) {
                    rooms.delete(roomId);
                    console.log(`Private room ${roomId} deleted as host left.`);
                    break;
                }
            }
        });

        socket.on('disconnect', () => {
            if (waitingPlayer === socket) {
                waitingPlayer = null;
            }

            // Clean up private rooms if host disconnects
            for (const [roomId, room] of rooms.entries()) {
                if (room.status === 'waiting' && room.player1 === socket) {
                    rooms.delete(roomId);
                    break;
                }
            }
        });
    });
};
