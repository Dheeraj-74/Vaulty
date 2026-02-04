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
            return <span className="text-text-muted text-xs font-medium">—</span>;
        }

        const colorMap = {
            'Owner': 'text-accent-purple',
            'Read': 'text-accent-green',
            'Write': 'text-accent-blue',
            'Audit': 'text-text-secondary'
        };

        return (
            <div className="text-[10px] font-bold text-center">
                {rights.map((right, index) => (
                    <span key={right}>
                        <span className={colorMap[right] || 'text-text-muted'}>{right}</span>
                        {index < rights.length - 1 && <span className="text-text-muted mx-0.5">/</span>}
                    </span>
                ))}
            </div>
        );
    };

    // Role badge helper
    const roleBadge = (role) => {
        const colors = {
            'CITIZEN': 'bg-accent-blue/15 text-accent-blue border-accent-blue/30',
            'VERIFIER': 'bg-accent-green/15 text-accent-green border-accent-green/30',
            'ADMIN': 'bg-accent-red/15 text-accent-red border-accent-red/30'
        };
        return (
            <span className={`text-[8px] px-1.5 py-0.5 rounded font-bold uppercase border ml-1 ${colors[role] || 'bg-dark-card'}`}>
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
                    className={`glass-button text-sm ${activeTab === 'matrix' ? 'bg-accent-purple text-black' : 'bg-dark-card text-text-secondary hover:bg-dark-elevated'}`}
                >
                    <Grid3X3 className="w-4 h-4" /> Access Control Matrix
                </button>
                <button
                    onClick={() => setActiveTab('logs')}
                    className={`glass-button text-sm ${activeTab === 'logs' ? 'bg-accent-red text-black' : 'bg-dark-card text-text-secondary hover:bg-dark-elevated'}`}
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
                    <div className="section-header">
                        <div className="icon-container">
                            <Grid3X3 className="w-8 h-8 text-accent-purple" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-accent-purple">Access Control Matrix</h2>
                            <p className="text-sm text-text-muted">Subjects (Users) × Objects (Documents) → Access Rights</p>
                        </div>
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap gap-3 mb-6 p-3 bg-dark-card rounded-xl border border-dark-border">
                        <span className="text-xs font-bold text-text-muted mr-2">Legend:</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-accent-purple/15 text-accent-purple border border-accent-purple/30">Owner</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-accent-green/15 text-accent-green border border-accent-green/30">Read</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-accent-blue/15 text-accent-blue border border-accent-blue/30">Write</span>
                        <span className="text-[10px] px-2 py-1 rounded font-bold bg-dark-elevated text-text-secondary border border-dark-border">Audit</span>
                    </div>

                    {matrixData.objects.length === 0 ? (
                        <div className="empty-state">
                            <p className="text-text-secondary font-medium text-lg">No documents in the system yet.</p>
                            <p className="text-sm text-text-muted">The matrix will populate when citizens upload documents.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse table-fixed">
                                <thead>
                                    <tr className="bg-dark-elevated">
                                        {/* Top-left corner cell - fixed width */}
                                        <th className="px-4 py-3 text-center font-bold text-text-secondary border border-dark-border bg-dark-card sticky left-0 z-10 w-48">
                                            <div className="flex items-center justify-center gap-1">
                                                <Users className="w-4 h-4 text-text-muted" />
                                                <span>Subject ↓</span>
                                                <span className="text-text-muted mx-1">/</span>
                                                <FileText className="w-4 h-4 text-text-muted" />
                                                <span>Object →</span>
                                            </div>
                                        </th>
                                        {/* Object (Document) Headers - equal width */}
                                        {matrixData.objects.map(obj => (
                                            <th key={obj.id} className="px-3 py-3 text-center border border-dark-border bg-dark-elevated" style={{ width: `${100 / (matrixData.objects.length + 1)}%` }}>
                                                <div className="text-[10px] font-bold text-text-primary leading-tight truncate">
                                                    {obj.label}
                                                </div>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {matrixData.subjects.map(subject => (
                                        <tr key={subject.id} className="hover:bg-dark-card transition-colors">
                                            {/* Subject (User) Row Header - fixed width */}
                                            <td className="px-4 py-3 border border-dark-border bg-dark-card font-bold text-text-primary sticky left-0 z-10 w-48 text-center">
                                                <div className="flex items-center justify-center gap-1 truncate">
                                                    {subject.username}
                                                    {roleBadge(subject.role)}
                                                </div>
                                            </td>
                                            {/* Matrix Cells - equal width */}
                                            {matrixData.objects.map(obj => (
                                                <td key={obj.id} className="px-2 py-2 border border-dark-border text-center bg-dark-surface">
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
                    <div className="section-header mb-8">
                        <div className="icon-container">
                            <ClipboardList className="w-8 h-8 text-accent-red" />
                        </div>
                        <h2 className="text-2xl font-bold text-accent-red">System Audit Trail</h2>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-dark-border">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-text-secondary uppercase bg-dark-elevated">
                                <tr>
                                    <th className="px-6 py-4 font-bold tracking-wider text-accent-red">Timestamp</th>
                                    <th className="px-6 py-4 font-bold tracking-wider text-accent-red">Action</th>
                                    <th className="px-6 py-4 font-bold tracking-wider text-accent-red">User</th>
                                    <th className="px-6 py-4 font-bold tracking-wider text-accent-red">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-dark-border">
                                {logs.map((log) => (
                                    <tr key={log.id} className="bg-dark-surface hover:bg-dark-card transition-all cursor-default">
                                        <td className="px-6 py-4 whitespace-nowrap text-text-muted font-mono text-xs">{new Date(log.timestamp).toLocaleString()}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${log.action === 'DOC_VERIFY' ? 'bg-accent-green/15 text-accent-green border-accent-green/30' :
                                                log.action === 'DOC_SHARE' ? 'bg-accent-blue/15 text-accent-blue border-accent-blue/30' :
                                                    log.action === 'ACCESS_REQUESTED' ? 'bg-accent-yellow/15 text-accent-yellow border-accent-yellow/30' :
                                                        log.action === 'ACCESS_DENIED' ? 'bg-accent-red/15 text-accent-red border-accent-red/30' :
                                                            'bg-dark-card text-text-muted border-dark-border'
                                                }`}>
                                                {log.action.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-bold text-text-primary">{log.username_snapshot}</td>
                                        <td className="px-6 py-4 text-xs text-text-muted font-mono">{log.details}</td>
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
