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
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden py-8">
            {/* Subtle Background Blobs */}
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-accent-purple/10 rounded-full filter blur-3xl opacity-30 animate-blob"></div>
            <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-accent-blue/10 rounded-full filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
            <div className="absolute bottom-[-10%] left-[20%] w-96 h-96 bg-accent-cyan/10 rounded-full filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel w-full max-w-md p-8 z-10 mx-4"
            >
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-dark-card mb-6 border border-dark-border">
                        <Lock className="w-10 h-10 text-accent-purple" />
                    </div>
                    <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-accent-purple to-accent-blue mb-2">
                        Vaulty
                    </h2>
                    <p className="text-text-secondary font-medium tracking-wide">Secure Digital Identity</p>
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
                                <User className="absolute left-4 top-4 h-5 w-5 text-text-muted group-focus-within:text-accent-blue transition-colors" />
                                <input name="username" placeholder="Username" onChange={handleChange} className="glass-input pl-12" required />
                            </div>
                            <div className="relative group">
                                <Key className="absolute left-4 top-4 h-5 w-5 text-text-muted group-focus-within:text-accent-blue transition-colors" />
                                <input name="password" type="password" placeholder="Password" onChange={handleChange} className="glass-input pl-12" required />
                            </div>

                            {error && <p className="text-accent-red text-sm text-center font-bold bg-accent-red/10 border border-accent-red/20 py-2 rounded-lg">{error}</p>}

                            <button disabled={loading} className="glass-button w-full bg-accent-blue text-black hover:bg-accent-blue/90">
                                {loading ? 'Validating...' : <>Login <ArrowRight className="w-5 h-5" /></>}
                            </button>

                            <div className="text-center mt-6">
                                <p className="text-sm text-text-secondary">New here? <Link to="/register" className="text-accent-purple font-bold hover:underline">Create Account</Link></p>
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
                            <div className="text-center bg-dark-card p-6 rounded-2xl border border-dark-border">
                                <ShieldCheck className="w-10 h-10 text-accent-yellow mx-auto mb-3" />
                                <h3 className="font-bold text-text-primary text-lg">Two-Factor Auth</h3>
                                <p className="text-sm text-text-secondary mt-1">Enter the 6-digit code from your terminal.</p>
                            </div>

                            <div className="relative">
                                <input
                                    name="otp"
                                    onChange={handleChange}
                                    className="glass-input w-full text-center text-3xl tracking-[0.5em] font-bold text-accent-purple placeholder:text-text-muted"
                                    maxLength={6}
                                    autoFocus
                                    required
                                />
                            </div>

                            {error && <p className="text-accent-red text-sm text-center font-bold bg-accent-red/10 border border-accent-red/20 py-2 rounded-lg">{error}</p>}

                            <button disabled={loading} className="glass-button w-full bg-accent-green text-black hover:bg-accent-green/90">
                                {loading ? 'Verifying...' : 'Unlock Vault'}
                            </button>

                            <button type="button" onClick={() => setStep(1)} className="w-full text-sm text-text-muted hover:text-accent-blue font-medium transition-colors">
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
