import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, User, Mail, Key, ArrowRight, ShieldCheck } from 'lucide-react';

const Login = () => {
    const { loginStep1, loginStep2 } = useAuth();
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({ username: '', password: '', otp: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleStep1 = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const res = await loginStep1(formData.username, formData.password);
        setLoading(false);
        if (res.success) {
            setStep(2);
        } else {
            setError(res.message);
        }
    };

    const handleStep2 = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const res = await loginStep2(formData.username, formData.otp);
        setLoading(false);
        if (res.success) {
            navigate('/dashboard');
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
            {/* Enhanced Background Blobs */}
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-pastel-purple rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob"></div>
            <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-pastel-cyan rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-2000"></div>
            <div className="absolute bottom-[-10%] left-[20%] w-96 h-96 bg-pastel-pink rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-blob animation-delay-4000"></div>

            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel w-full max-w-md p-8 z-10 mx-4 shadow-2xl border-white/80"
            >
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white/80 mb-6 shadow-lg border border-white">
                        <Lock className="w-10 h-10 text-deep-purple" />
                    </div>
                    <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-deep-purple to-deep-blue mb-2">
                        Vaulty
                    </h2>
                    <p className="text-gray-500 font-medium tracking-wide">Secure Digital Identity</p>
                </div>

                <AnimatePresence mode="wait">
                    {step === 1 ? (
                        <motion.form
                            key="step1"
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            onSubmit={handleStep1}
                            className="space-y-5"
                        >
                            <div className="relative group">
                                <User className="absolute left-4 top-4 h-5 w-5 text-gray-400 group-focus-within:text-deep-blue transition-colors" />
                                <input name="username" placeholder="Username" onChange={handleChange} className="glass-input pl-12" required />
                            </div>
                            <div className="relative group">
                                <Key className="absolute left-4 top-4 h-5 w-5 text-gray-400 group-focus-within:text-deep-blue transition-colors" />
                                <input name="password" type="password" placeholder="Password" onChange={handleChange} className="glass-input pl-12" required />
                            </div>

                            {error && <p className="text-deep-red text-sm text-center font-bold bg-red-100 py-2 rounded-lg">{error}</p>}

                            <button disabled={loading} className="glass-button w-full bg-deep-blue text-white hover:bg-deep-blue/90 shadow-blue-300/50">
                                {loading ? 'Validating...' : <>Next Step <ArrowRight className="w-5 h-5" /></>}
                            </button>

                            <div className="text-center mt-6">
                                <p className="text-sm text-gray-500">New here? <Link to="/register" className="text-deep-purple font-bold hover:underline">Create Account</Link></p>
                            </div>
                        </motion.form>
                    ) : (
                        <motion.form
                            key="step2"
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: 20, opacity: 0 }}
                            onSubmit={handleStep2}
                            className="space-y-6"
                        >
                            <div className="text-center bg-yellow-50/50 p-6 rounded-2xl border border-yellow-200 shadow-sm">
                                <ShieldCheck className="w-10 h-10 text-deep-yellow mx-auto mb-3" />
                                <h3 className="font-bold text-gray-700 text-lg">Two-Factor Auth</h3>
                                <p className="text-sm text-gray-500 mt-1">Enter the 6-digit code from your terminal.</p>
                            </div>

                            <div className="relative">
                                <input
                                    name="otp"
                                    placeholder="000 000"
                                    onChange={handleChange}
                                    className="glass-input w-full text-center text-3xl tracking-[0.5em] font-bold text-deep-purple placeholder:text-gray-300"
                                    maxLength={6}
                                    autoFocus
                                    required
                                />
                            </div>

                            {error && <p className="text-deep-red text-sm text-center font-bold bg-red-100 py-2 rounded-lg">{error}</p>}

                            <button disabled={loading} className="glass-button w-full bg-deep-green text-white hover:bg-deep-green/90 shadow-green-300/50">
                                {loading ? 'Verifying...' : 'Unlock Vault'}
                            </button>

                            <button type="button" onClick={() => setStep(1)} className="w-full text-sm text-gray-400 hover:text-deep-blue font-medium transition-colors">
                                Back to Login
                            </button>
                        </motion.form>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default Login;
