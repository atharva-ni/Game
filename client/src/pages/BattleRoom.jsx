import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Play, Send, Clock, AlertTriangle, CheckCircle, XCircle, Terminal } from 'lucide-react';
import clsx from 'clsx';
import { socket } from '../socket';
import { useAuth } from '../context/AuthContext';

const BattleRoom = () => {
    const { roomId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();

    // State from navigation or defaults
    const [problem, setProblem] = useState(location.state?.problem || null);
    const [opponent, setOpponent] = useState(location.state?.opponent || null);
    const [endTime, setEndTime] = useState(location.state?.endTime || null);
    const [timeLeft, setTimeLeft] = useState('00:00');

    const [code, setCode] = useState('// Write your code here\n');
    const [language, setLanguage] = useState('cpp');
    const [output, setOutput] = useState('');
    const [status, setStatus] = useState(null); // 'running', 'success', 'error', 'accepted', 'wrong_answer'

    useEffect(() => {
        if (!problem) {
            // Fallback or redirect if no state (user refreshed)
            // For MVP, just redirect to dashboard
            navigate('/');
        }

        const timer = setInterval(() => {
            if (!endTime) return;
            const now = Date.now();
            const diff = endTime - now;

            if (diff <= 0) {
                setTimeLeft('00:00');
                clearInterval(timer);
                return;
            }

            const minutes = Math.floor(diff / 60000);
            const seconds = Math.floor((diff % 60000) / 1000);
            setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        }, 1000);

        socket.on('submissionResult', (data) => {
            setStatus(data.status === 'Accepted' ? 'success' : 'error');
            setOutput(`Status: ${data.status} \nOutput: ${data.output || ''} \nExpected: ${data.expected || '?'} `);
        });

        socket.on('opponentSubmission', (data) => {
            // Show notification? 
            console.log('Opponent submitted:', data);
        });

        socket.on('gameEnded', (data) => {
            alert(`Game Over! Winner: ${data.winner} `);
            navigate('/');
        });

        return () => {
            clearInterval(timer);
            socket.off('submissionResult');
            socket.off('opponentSubmission');
            socket.off('gameEnded');
        };
    }, [problem, navigate, endTime]);

    const handleRun = () => {
        setStatus('running');
        setOutput('Running tests locally not implemented in MVP. Use Submit.');
    };

    const handleSubmit = () => {
        setStatus('running');
        setOutput('Submitting to server...');
        socket.emit('submitCode', { roomId, code, language });
    };

    if (!problem) return <div className="p-8 text-white">Loading...</div>;

    return (
        <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
            {/* Left Panel: Problem Statement */}
            <div className="w-1/3 bg-cyber-dark border-r border-cyber-gray p-6 overflow-y-auto custom-scrollbar">
                <div className="flex justify-between items-start mb-6">
                    <h1 className="text-2xl font-bold text-white">{problem.title}</h1>
                    <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-2 text-cyber-primary border border-cyber-primary/30 px-3 py-1 rounded-full bg-cyber-primary/10">
                            <Clock className="w-4 h-4" />
                            <span className="font-mono font-bold text-lg">{timeLeft}</span>
                        </div>
                        {opponent && <div className="text-xs text-gray-400">vs {opponent.username}</div>}
                    </div>
                </div>

                <div className="prose prose-invert max-w-none">
                    <p className="text-gray-300 mb-6 whitespace-pre-wrap">{problem.description}</p>

                    <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                        <Terminal className="w-5 h-5 text-cyber-secondary" />
                        Sample Input
                    </h3>
                    <div className="bg-cyber-black p-4 rounded-lg border border-cyber-gray mb-4">
                        <code className="block bg-cyber-gray/30 p-2 rounded text-white font-mono text-sm whitespace-pre-wrap">{problem.sampleInput}</code>
                    </div>

                    <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                        <Terminal className="w-5 h-5 text-cyber-secondary" />
                        Sample Output
                    </h3>
                    <div className="bg-cyber-black p-4 rounded-lg border border-cyber-gray mb-6">
                        <code className="block bg-cyber-gray/30 p-2 rounded text-cyber-primary font-mono text-sm whitespace-pre-wrap">{problem.sampleOutput}</code>
                    </div>

                    <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-yellow-500" />
                        Constraints
                    </h3>
                    <p className="text-gray-400 font-mono text-sm whitespace-pre-wrap">{problem.constraints}</p>
                </div>
            </div>

            {/* Right Panel: Editor & Console */}
            <div className="w-2/3 flex flex-col bg-cyber-black">
                {/* Auto-complete Header */}
                <div className="h-12 bg-cyber-dark border-b border-cyber-gray flex items-center justify-between px-4">
                    <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="bg-cyber-black text-white border border-cyber-gray rounded px-3 py-1 focus:outline-none focus:border-cyber-primary text-sm font-mono"
                    >
                        <option value="cpp">C++</option>
                        <option value="python">Python</option>
                    </select>

                    <div className="flex gap-3">
                        <button
                            onClick={handleRun}
                            className="flex items-center gap-2 px-4 py-1.5 bg-cyber-gray hover:bg-gray-700 text-white rounded text-sm font-bold transition-colors"
                        >
                            <Play className="w-4 h-4" /> Run
                        </button>
                        <button
                            onClick={handleSubmit}
                            className="flex items-center gap-2 px-4 py-1.5 bg-cyber-primary hover:bg-cyber-secondary text-black rounded text-sm font-bold transition-colors shadow-lg shadow-cyber-primary/20"
                        >
                            <Send className="w-4 h-4" /> Submit
                        </button>
                    </div>
                </div>

                {/* Monaco Editor */}
                <div className="flex-1 overflow-hidden relative">
                    <Editor
                        height="100%"
                        language={language === 'python' ? 'python' : 'cpp'}
                        theme="vs-dark"
                        value={code}
                        onChange={(value) => setCode(value)}
                        options={{
                            minimap: { enabled: false },
                            fontSize: 14,
                            fontFamily: 'Fira Code',
                            scrollBeyondLastLine: false,
                            automaticLayout: true,
                            padding: { top: 16 }
                        }}
                    />
                </div>

                {/* Console / Output */}
                <div className="h-48 bg-cyber-dark border-t border-cyber-gray flex flex-col">
                    <div className="px-4 py-2 border-b border-cyber-gray/50 bg-black/20 flex justify-between items-center">
                        <span className="text-xs font-mono text-gray-400 uppercase tracking-widest">Console Output</span>
                        {status === 'success' && <span className="text-xs font-bold text-cyber-primary flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Accepted</span>}
                        {status === 'error' && <span className="text-xs font-bold text-cyber-danger flex items-center gap-1"><XCircle className="w-3 h-3" /> Error / Failed</span>}
                        {status === 'running' && <span className="text-xs font-bold text-yellow-500 animate-pulse">Running...</span>}
                    </div>
                    <div className="p-4 font-mono text-sm overflow-y-auto flex-1 custom-scrollbar">
                        {output ? (
                            <pre className={clsx(
                                "whitespace-pre-wrap",
                                status === 'error' ? 'text-red-400' : 'text-gray-300'
                            )}>
                                {output}
                            </pre>
                        ) : (
                            <span className="text-gray-600 italic">Run code to see output...</span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BattleRoom;
