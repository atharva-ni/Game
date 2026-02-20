import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Terminal, Lock, Mail, User } from 'lucide-react';

const Login = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const { login, register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        let res;
        if (isLogin) {
            res = await login(formData.email, formData.password);
        } else {
            res = await register(formData.username, formData.email, formData.password);
            if (res.success) {
                setIsLogin(true);
                setError('Registration successful! Please login.');
                return;
            }
        }

        if (res.success) {
            navigate('/');
        } else {
            setError(res.error);
        }
    };

    return (
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-cyber-dark/50 p-8 rounded-xl border border-cyber-gray shadow-2xl backdrop-blur-sm">
                <div className="flex flex-col items-center mb-8">
                    <div className="p-3 bg-cyber-primary/10 rounded-full mb-4">
                        <Terminal className="w-8 h-8 text-cyber-primary" />
                    </div>
                    <h2 className="text-2xl font-bold font-mono tracking-wider text-white">
                        {isLogin ? 'SYSTEM_LOGIN' : 'NEW_OPERATIVE'}
                    </h2>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-cyber-danger/10 border border-cyber-danger/50 text-cyber-danger text-sm rounded">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {!isLogin && (
                        <div className="relative">
                            <User className="absolute left-3 top-3 h-5 w-5 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Username"
                                className="w-full bg-cyber-black border border-cyber-gray rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-cyber-primary transition-colors text-white"
                                value={formData.username}
                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                required={!isLogin}
                            />
                        </div>
                    )}

                    <div className="relative">
                        <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-500" />
                        <input
                            type="email"
                            placeholder="Email Address"
                            className="w-full bg-cyber-black border border-cyber-gray rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-cyber-primary transition-colors text-white"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>

                    <div className="relative">
                        <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-500" />
                        <input
                            type="password"
                            placeholder="Password"
                            className="w-full bg-cyber-black border border-cyber-gray rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-cyber-primary transition-colors text-white"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-cyber-primary text-black font-bold py-2 rounded-lg hover:bg-cyber-secondary transition-colors mt-6 uppercase tracking-wider"
                    >
                        {isLogin ? 'Authenticate' : 'Register'}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm text-gray-400">
                    {isLogin ? "Don't have access? " : "Already an operative? "}
                    <button
                        onClick={() => setIsLogin(!isLogin)}
                        className="text-cyber-primary hover:underline font-bold"
                    >
                        {isLogin ? 'Request Access' : 'Login'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Login;
