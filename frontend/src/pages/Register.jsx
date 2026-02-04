import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, User, Mail, Key, Briefcase } from 'lucide-react';

const Register = () => {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        username: '', email: '', password: '', role: 'citizen'
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const res = await register(formData.username, formData.email, formData.password, formData.role);
        setLoading(false);
        if (res.success) {
            navigate('/login');
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden py-8">
            {/* Subtle Background Blobs */}
            <div className="absolute top-[10%] right-[10%] w-96 h-96 bg-accent-green/10 rounded-full filter blur-3xl opacity-30 animate-blob"></div>
            <div className="absolute bottom-[10%] left-[10%] w-96 h-96 bg-accent-blue/10 rounded-full filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-panel w-full max-w-md p-8 z-10 mx-4"
            >
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-dark-card mb-6 border border-dark-border">
                        <UserPlus className="w-10 h-10 text-accent-green" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-accent-green to-accent-blue">
                        Join Vaulty
                    </h2>
                    <p className="text-text-secondary font-medium tracking-wide mt-2">Secure Digital Identity System</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative group">
                        <User className="absolute left-4 top-4 h-5 w-5 text-text-muted group-focus-within:text-accent-green transition-colors" />
                        <input name="username" placeholder="Username" onChange={handleChange} className="glass-input pl-12" required />
                    </div>
                    <div className="relative group">
                        <Mail className="absolute left-4 top-4 h-5 w-5 text-text-muted group-focus-within:text-accent-green transition-colors" />
                        <input name="email" type="email" placeholder="Email" onChange={handleChange} className="glass-input pl-12" required />
                    </div>
                    <div className="relative group">
                        <Key className="absolute left-4 top-4 h-5 w-5 text-text-muted group-focus-within:text-accent-green transition-colors" />
                        <input name="password" type="password" placeholder="Password" onChange={handleChange} className="glass-input pl-12" required />
                    </div>

                    <div className="relative group">
                        <Briefcase className="absolute left-4 top-4 h-5 w-5 text-text-muted group-focus-within:text-accent-green transition-colors" />
                        <select name="role" onChange={handleChange} className="glass-input pl-12 appearance-none cursor-pointer">
                            <option value="citizen">Citizen (Owner)</option>
                            <option value="verifier">Verifier (Bank/Employer)</option>
                            <option value="admin">Admin</option>
                        </select>
                        <div className="absolute right-4 top-4 pointer-events-none text-text-muted">▼</div>
                    </div>

                    {error && <p className="text-accent-red text-sm text-center font-bold bg-accent-red/10 border border-accent-red/20 py-2 rounded-lg">{error}</p>}

                    <button disabled={loading} className="glass-button w-full bg-accent-green text-black hover:bg-accent-green/90 mt-4">
                        {loading ? 'Registering...' : 'Create Account'}
                    </button>

                    <div className="text-center mt-6">
                        <p className="text-sm text-text-secondary">Already have an account? <Link to="/login" className="text-accent-blue font-bold hover:underline">Login</Link></p>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};

export default Register;
