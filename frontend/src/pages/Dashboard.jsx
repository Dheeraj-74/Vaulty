import { useAuth } from '../context/AuthContext';
import { LogOut } from 'lucide-react';
import CitizenDashboard from '../components/CitizenDashboard';
import VerifierDashboard from '../components/VerifierDashboard';
import AdminDashboard from '../components/AdminDashboard';

const Dashboard = () => {
    const { user, logout } = useAuth();

    return (
        <div className="min-h-screen bg-pastel-white p-6">
            <header className="glass-panel p-4 flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-700">Vaulty</h1>
                <div className="flex items-center gap-4">
                    <span className="text-sm font-medium bg-pastel-blue/30 px-3 py-1 rounded-full text-blue-700">
                        @{user?.username}
                    </span>
                    <button onClick={logout} className="glass-button flex items-center gap-2 text-red-500 hover:bg-red-50">
                        <LogOut className="w-4 h-4" /> Logout
                    </button>
                </div>
            </header>

            {user?.role === 'citizen' && <CitizenDashboard user={user} />}
            {user?.role === 'verifier' && <VerifierDashboard />}
            {user?.role === 'admin' && <AdminDashboard />}

            {/* Fallback for unknown role */}
            {!['citizen', 'verifier', 'admin'].includes(user?.role) && (
                <div className="glass-panel p-8 text-center">
                    <h2 className="text-3xl font-light text-gray-600 mb-4">Welcome to your Secure Vault</h2>
                    <p className="text-gray-400">Your account role is not recognized or loading...</p>
                    <p className="text-xs text-gray-300 mt-2">Role: {user?.role}</p>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
