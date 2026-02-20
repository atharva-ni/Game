import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Swords, Trophy, History, Zap } from 'lucide-react';
import { socket } from '../socket';

const Dashboard = () => {
    const { user } = useAuth();
    const [joinRoomId, setJoinRoomId] = useState('');
    const [createdRoomId, setCreatedRoomId] = useState(null);
    const [findingMatch, setFindingMatch] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (user) {
            socket.connect();
        }

        const onMatchFound = (data) => {
            setFindingMatch(false);
            setCreatedRoomId(null);
            navigate(`/battle/${data.roomId}`, { state: data });
        };

        const onPrivateRoomCreated = ({ roomId }) => {
            setCreatedRoomId(roomId);
            setFindingMatch(true);
        };

        const onSocketError = ({ message }) => {
            setFindingMatch(false);
            setCreatedRoomId(null);
            alert(message); // Simple alert for now
        };

        socket.on('matchFound', onMatchFound);
        socket.on('privateRoomCreated', onPrivateRoomCreated);
        socket.on('error', onSocketError);

        return () => {
            socket.off('matchFound', onMatchFound);
            socket.off('privateRoomCreated', onPrivateRoomCreated);
            socket.off('error', onSocketError);
        };
    }, [user, navigate]);

    const handleFindMatch = () => {
        if (!user) return;
        setFindingMatch(true);
        socket.emit('joinQueue', user);
    };

    const handleCreateRoom = () => {
        if (!user) return;
        socket.emit('createPrivateRoom', user);
    };

    const handleJoinRoom = () => {
        if (!user || !joinRoomId) return;
        setFindingMatch(true);
        socket.emit('joinPrivateRoom', { roomId: joinRoomId, userData: user });
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <h1 className="text-3xl font-bold font-mono mb-8 text-white">
                WELCOME BACK, <span className="text-cyber-primary">{user?.username}</span>
            </h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <div className="bg-cyber-dark border border-cyber-gray p-6 rounded-xl">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="p-3 bg-yellow-500/10 rounded-lg text-yellow-500">
                            <Trophy className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-gray-400 text-sm">Create Rating</p>
                            <p className="text-2xl font-bold">{user?.rating}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-cyber-dark border border-cyber-gray p-6 rounded-xl">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="p-3 bg-blue-500/10 rounded-lg text-blue-500">
                            <Zap className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-gray-400 text-sm">Total Wins</p>
                            <p className="text-2xl font-bold">{user?.wins || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-cyber-dark border border-cyber-gray p-6 rounded-xl">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="p-3 bg-purple-500/10 rounded-lg text-purple-500">
                            <History className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-gray-400 text-sm">Recent Matches</p>
                            <p className="text-2xl font-bold">{user?.matches?.length || 0}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Matchmaking Section */}
            <div className="flex flex-col items-center justify-center mb-16 gap-8">
                {/* Main Action Area */}
                <div className="relative w-full max-w-md">
                    {findingMatch ? (
                        <div className="bg-cyber-dark border border-cyber-primary/30 p-8 rounded-2xl flex flex-col items-center animate-pulse shadow-[0_0_30px_rgba(0,255,255,0.1)]">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyber-primary mb-4"></div>
                            <h3 className="text-xl font-bold text-white mb-2">
                                {createdRoomId ? 'WAITING FOR PLAYER 2' : 'SEARCHING FOR OPPONENT...'}
                            </h3>
                            {createdRoomId && (
                                <div className="bg-black/50 px-6 py-3 rounded-lg border border-cyber-gray mt-2 flex flex-col items-center">
                                    <span className="text-xs text-gray-400 uppercase tracking-widest mb-1">Room Code</span>
                                    <span className="text-3xl font-mono font-bold text-cyber-primary tracking-widest select-all">
                                        {createdRoomId}
                                    </span>
                                </div>
                            )}
                            <button
                                onClick={() => {
                                    setFindingMatch(false);
                                    setCreatedRoomId(null);
                                    socket.emit('leaveQueue'); // Optional/TODO
                                }}
                                className="mt-6 text-sm text-red-400 hover:text-red-300 underline"
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            <button
                                onClick={handleFindMatch}
                                className="relative group w-full py-6 bg-cyber-primary text-black font-bold text-xl rounded-2xl hover:bg-cyber-secondary transition-all transform hover:scale-[1.02] overflow-hidden"
                            >
                                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                <div className="flex items-center justify-center gap-3 relative z-10">
                                    <Swords className="h-8 w-8" />
                                    <span>FIND RANKED MATCH</span>
                                </div>
                            </button>

                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={handleCreateRoom}
                                    className="px-4 py-4 bg-cyber-dark border border-cyber-gray hover:border-cyber-primary text-white font-bold rounded-xl transition-all hover:bg-cyber-gray/50 flex flex-col items-center gap-2"
                                >
                                    <span className="text-sm uppercase tracking-wider text-gray-400">Create Private</span>
                                    <span className="text-lg">Host Room</span>
                                </button>

                                <div className="flex flex-col gap-2">
                                    <input
                                        type="text"
                                        value={joinRoomId}
                                        onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                                        placeholder="ENTER CODE"
                                        className="w-full bg-cyber-black border border-cyber-gray rounded-lg px-4 py-2 text-center font-mono text-white focus:outline-none focus:border-cyber-primary uppercase"
                                    />
                                    <button
                                        onClick={handleJoinRoom}
                                        disabled={!joinRoomId}
                                        className="w-full py-2 bg-cyber-gray hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-colors"
                                    >
                                        JOIN PARTY
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-cyber-dark/50 border border-cyber-gray rounded-xl p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <History className="h-5 w-5 text-gray-400" />
                    RECENT BATTLES
                </h2>
                {user?.matches && user.matches.length > 0 ? (
                    <div className="space-y-4">
                        {user.matches.map((match) => {
                            // Find current user's status in the match
                            // Note: match.players might be populated or raw depending on auth response depth
                            // Logic supports populated player objects
                            const myStats = match.players?.find(p => p.user === user.id) || {};
                            const opponent = match.players?.find(p => p.user !== user.id) || {};
                            const isWin = myStats.status === 'won';

                            return (
                                <div key={match._id} className="bg-cyber-black p-4 rounded-lg flex justify-between items-center border border-cyber-gray hover:border-cyber-primary transition-colors">
                                    <div>
                                        <div className={`font-bold text-lg ${isWin ? "text-green-400" : "text-red-400"}`}>
                                            {isWin ? "VICTORY" : "DEFEAT"}
                                        </div>
                                        <div className="text-gray-400 text-sm">
                                            vs {opponent.username || 'Unknown'}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-mono text-cyber-primary">
                                            {new Date(match.endTime).toLocaleDateString()}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                            {myStats.score} pts
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-gray-500 text-center py-8">
                        No recent battles found. Start a match to rank up!
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
