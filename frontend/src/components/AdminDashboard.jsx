import { useState, useEffect } from 'react';
import api from '../api/axios';
import { ClipboardList, Shield, Grid3X3, Users, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

const AdminDashboard = () => {
    const [logs, setLogs] = useState([]);
    const [matrixData, setMatrixData] = useState({ subjects: [], objects: [], matrix: {} });
    const [activeTab, setActiveTab] = useState('matrix'); // Default to Matrix view

    useEffect(() => {
        fetchLogs();
        fetchMatrix();
    }, []);

    const fetchLogs = async () => {
        try {
            const res = await api.get('/admin/logs');
            setLogs(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchMatrix = async () => {
        try {
            const res = await api.get('/admin/access-matrix');
            setMatrixData(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    // Helper to render access rights as full words with slashes
    const renderRights = (rights) => {
        if (!rights || rights.length === 0) {
            return <span className="text-gray-300 text-xs font-medium">—</span>;
        }

        const colorMap = {
            'Owner': 'text-purple-700',
            'Read': 'text-green-700',
            'Write': 'text-blue-700',
            'Audit': 'text-gray-600'
        };

        return (
            <div className="text-[10px] font-bold text-center">
                {rights.map((right, index) => (
                    <span key={right}>
                        <span className={colorMap[right] || 'text-gray-600'}>{right}</span>
                        {index < rights.length - 1 && <span className="text-gray-400 mx-0.5">/</span>}
                    </span>
                ))}
            </div>
        );
    };

    // Role badge helper
    const roleBadge = (role) => {
        const colors = {
            'CITIZEN': 'bg-blue-50 text-blue-600 border-blue-200',
            'VERIFIER': 'bg-green-50 text-green-600 border-green-200',
            'ADMIN': 'bg-red-50 text-red-600 border-red-200'
        };
        return (
            <span className={`text-[8px] px-1.5 py-0.5 rounded font-bold uppercase border ml-1 ${colors[role] || 'bg-gray-100'}`}>
                {role.charAt(0)}
            </span>
        );
    };

    return (
        <div className="space-y-8">
            {/* Tab Navigation */}
            <div className="flex gap-4">
                <button
                    onClick={() => setActiveTab('matrix')}
                    className={`glass-button text-sm ${activeTab === 'matrix' ? 'bg-deep-purple text-white shadow-purple-300/50' : 'bg-white/50 text-gray-600 hover:bg-white/80'}`}
                >
                    <Grid3X3 className="w-4 h-4" /> Access Control Matrix
                </button>
                <button
                    onClick={() => setActiveTab('logs')}
                    className={`glass-button text-sm ${activeTab === 'logs' ? 'bg-deep-red text-white shadow-red-300/50' : 'bg-white/50 text-gray-600 hover:bg-white/80'}`}
                >
                    <ClipboardList className="w-4 h-4" /> Audit Logs
                </button>
            </div>

            {/* Access Control Matrix Section */}
            {activeTab === 'matrix' && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-panel p-8"
                >
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-3 bg-white/50 rounded-full shadow-sm">
                            <Grid3X3 className="w-8 h-8 text-deep-purple" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-deep-purple">Access Control Matrix</h2>
                            <p className="text-sm text-gray-500">Subjects (Users) × Objects (Documents) → Access Rights</p>
                        </div>
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap gap-3 mb-6 p-3 bg-white/40 rounded-xl border border-white/60">
                        <span className="text-xs font-bold text-gray-500 mr-2">Legend:</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-purple-100 text-purple-700 border border-purple-200">Owner</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-green-100 text-green-700 border border-green-200">Read</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-blue-100 text-blue-700 border border-blue-200">Write</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-gray-100 text-gray-600 border border-gray-200">Audit</span>
                    </div>

                    {matrixData.objects.length === 0 ? (
                        <div className="text-center p-12 bg-white/30 rounded-2xl border border-dashed border-gray-300">
                            <p className="text-gray-500 font-medium text-lg">No documents in the system yet.</p>
                            <p className="text-sm text-gray-400">The matrix will populate when citizens upload documents.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/80">
                                        {/* Top-left corner cell */}
                                        <th className="px-4 py-3 text-left font-bold text-gray-500 border border-gray-200 bg-gray-100/80 sticky left-0 z-10">
                                            <div className="flex items-center gap-1">
                                                <Users className="w-4 h-4 text-gray-400" />
                                                <span>Subject ↓</span>
                                                <span className="text-gray-300 mx-1">/</span>
                                                <FileText className="w-4 h-4 text-gray-400" />
                                                <span>Object →</span>
                                            </div>
                                        </th>
                                        {/* Object (Document) Headers */}
                                        {matrixData.objects.map(obj => (
                                            <th key={obj.id} className="px-3 py-3 text-center border border-gray-200 bg-gray-50/80 min-w-[100px]">
                                                <div className="text-[10px] font-bold text-gray-700 leading-tight">
                                                    {obj.label}
                                                </div>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {matrixData.subjects.map(subject => (
                                        <tr key={subject.id} className="hover:bg-white/60 transition-colors">
                                            {/* Subject (User) Row Header */}
                                            <td className="px-4 py-3 border border-gray-200 bg-white/60 font-bold text-gray-800 sticky left-0 z-10">
                                                <div className="flex items-center gap-1">
                                                    {subject.username}
                                                    {roleBadge(subject.role)}
                                                </div>
                                            </td>
                                            {/* Matrix Cells */}
                                            {matrixData.objects.map(obj => (
                                                <td key={obj.id} className="px-2 py-2 border border-gray-200 text-center bg-white/40">
                                                    {renderRights(matrixData.matrix[subject.id]?.[obj.id])}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </motion.div>
            )}

            {/* Audit Logs Section */}
            {activeTab === 'logs' && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-panel p-8"
                >
                    <div className="flex items-center gap-3 mb-8">
                        <div className="p-3 bg-white/50 rounded-full shadow-sm">
                            <ClipboardList className="w-8 h-8 text-deep-red" />
                        </div>
                        <h2 className="text-2xl font-bold text-deep-red">System Audit Trail</h2>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-white shadow-sm">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50/50 backdrop-blur-sm">
                                <tr>
                                    <th className="px-6 py-4 font-bold tracking-wider text-deep-red">Timestamp</th>
                                    <th className="px-6 py-4 font-bold tracking-wider text-deep-red">Action</th>
                                    <th className="px-6 py-4 font-bold tracking-wider text-deep-red">User</th>
                                    <th className="px-6 py-4 font-bold tracking-wider text-deep-red">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {logs.map((log) => (
                                    <tr key={log.id} className="bg-white/40 hover:bg-white/80 transition-all hover:scale-[1.01] hover:shadow-md cursor-default">
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-600 font-mono text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide border shadow-sm ${log.action === 'DOC_VERIFY' ? 'bg-green-100 text-green-700 border-green-200' :
                                                log.action === 'DOC_SHARE' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                                    log.action === 'ACCESS_REQUESTED' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                                        log.action === 'ACCESS_DENIED' ? 'bg-red-100 text-red-700 border-red-200' :
                                                            'bg-gray-100 text-gray-700 border-gray-200'
                                                }`}>
                                                {log.action.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-bold text-gray-800">{log.username_snapshot}</td>
                                        <td className="px-6 py-4 text-xs text-gray-500 font-mono">{log.details}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            )}
        </div>
    );
};

export default AdminDashboard;
