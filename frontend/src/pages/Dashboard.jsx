import { useAuth } from '../context/AuthContext';
import { LogOut } from 'lucide-react';
import CitizenDashboard from '../components/CitizenDashboard';
import VerifierDashboard from '../components/VerifierDashboard';
import AdminDashboard from '../components/AdminDashboard';

const getRoleDisplay = (role) => {
    const roleMap = {
        'citizen': 'Citizen',
        'verifier': 'Verifier',
        'admin': 'Admin'
    };
    return roleMap[role] || role;
};

const Dashboard = () => {
    const { user, logout } = useAuth();

    return (
        <div className="min-h-screen p-6 relative overflow-hidden">
            {/* Floating Background Blobs */}
            <div className="fixed top-[-10%] left-[-5%] w-[600px] h-[600px] bg-purple-500/10 rounded-full filter blur-[100px] animate-blob pointer-events-none"></div>
            <div className="fixed top-[30%] right-[-10%] w-[700px] h-[700px] bg-blue-500/8 rounded-full filter blur-[100px] animate-blob animation-delay-2000 pointer-events-none"></div>
            <div className="fixed bottom-[-15%] left-[20%] w-[600px] h-[600px] bg-cyan-500/8 rounded-full filter blur-[100px] animate-blob animation-delay-4000 pointer-events-none"></div>

            <header className="glass-panel p-4 flex justify-between items-center mb-6 relative z-10">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-accent-purple to-accent-blue bg-clip-text text-transparent">Vaulty</h1>
                <div className="flex items-center gap-4">
                    <span className="role-badge">
                        {getRoleDisplay(user?.role)}
                    </span>
                    <button onClick={logout} className="glass-button flex items-center gap-2 text-accent-red hover:bg-accent-red/10">
                        <LogOut className="w-4 h-4" /> Logout
                    </button>
                </div>
            </header>

            <div className="relative z-10">
                {user?.role === 'citizen' && <CitizenDashboard user={user} />}
                {user?.role === 'verifier' && <VerifierDashboard />}
                {user?.role === 'admin' && <AdminDashboard />}
            </div>

            {/* Fallback for unknown role */}
            {!['citizen', 'verifier', 'admin'].includes(user?.role) && (
                <div className="glass-panel p-8 text-center relative z-10">
                    <h2 className="text-3xl font-light text-text-primary mb-4">Welcome to your Secure Vault</h2>
                    <p className="text-text-secondary">Your account role is not recognized or loading...</p>
                    <p className="text-xs text-text-muted mt-2">Role: {user?.role}</p>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
