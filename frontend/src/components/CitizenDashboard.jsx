import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Upload, FileText, CheckCircle, Shield, XCircle, Eye } from 'lucide-react';
import { motion } from 'framer-motion';

const CitizenDashboard = ({ user }) => {
    const [documents, setDocuments] = useState([]);
    const [requests, setRequests] = useState([]);
    const [verificationLogs, setVerificationLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [uploadData, setUploadData] = useState({ file: null, category: 'passport' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            // Fetch My Docs
            const docRes = await api.get('/documents/my-documents');
            const docs = docRes.data;
            setDocuments(docs);

            // Fetch Incoming access requests
            const reqRes = await api.get('/documents/access-requests');
            setRequests(reqRes.data);

            // Fetch Logs (Who verified me?)
            try {
                const logRes = await api.get('/documents/my-logs');
                setVerificationLogs(logRes.data);
            } catch (e) { console.error("Log fetch failed", e); }

        } catch (err) {
            console.error(err);
        }
    };

    // TEMPORARY: Since I missed /my-documents endpoint, I will add it to the backend in the next turn. 
    // I will code this component assuming the endpoint exists: GET /documents/my-documents

    const handleUpload = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('file', uploadData.file);
        formData.append('category', uploadData.category);

        try {
            setLoading(true);
            await api.post('/documents/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            alert("Document Uploaded & Encrypted (AES-256)!");
            setUploadData({ file: null, category: 'passport' }); // Reset form
            setLoading(false);
            fetchData(); // Refresh list
        } catch (err) {
            alert("Upload Failed");
            setLoading(false);
        }
    };

    const handleApprove = async (reqId) => {
        try {
            await api.post(`/documents/approve-request/${reqId}`);
            alert("Access Granted & Key Shared (RSA Encrypted)!");
            fetchData();
        } catch (err) {
            alert("Approval Failed");
        }
    };

    // Helper to check verification status
    const getVerificationStatus = (docId) => {
        const log = verificationLogs.find(l => l.document_id === docId);
        return log ? `Verified by ${log.verifier}` : null;
    };

    // Viewer State
    const [viewingDoc, setViewingDoc] = useState(null);
    const [decryptedContent, setDecryptedContent] = useState(null);

    const handleView = async (doc) => {
        // Toggle: if clicking same doc, close it
        if (viewingDoc && viewingDoc.id === doc.id) {
            setViewingDoc(null);
            setDecryptedContent(null);
            return;
        }

        setViewingDoc(doc);
        setDecryptedContent({ type: 'loading' });
        try {
            const res = await api.get(`/documents/view/${doc.id}`, { responseType: 'blob' });

            const extension = doc.filename.split('.').pop().toLowerCase();
            let mimeType = 'text/plain';
            if (['png', 'jpg', 'jpeg', 'gif'].includes(extension)) mimeType = 'image/' + (extension === 'jpg' ? 'jpeg' : extension);
            if (extension === 'pdf') mimeType = 'application/pdf';

            const url = window.URL.createObjectURL(new Blob([res.data], { type: mimeType }));
            setDecryptedContent({ type: 'content', url, mimeType });
        } catch (err) {
            setDecryptedContent({ type: 'error', message: "Failed to decrypt document." });
        }
    };

    return (
        <div className="space-y-8 relative">
            {/* Modal for Viewing Document */}
            {viewingDoc && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="glass-panel w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
                    >
                        <div className="p-4 border-b border-dark-border flex justify-between items-center bg-dark-elevated">
                            <h3 className="font-bold text-lg text-text-primary flex items-center gap-2">
                                <Eye className="w-5 h-5 text-accent-blue" />
                                {viewingDoc.filename}
                            </h3>
                            <button onClick={() => setViewingDoc(null)} className="p-2 hover:bg-dark-card rounded-full transition-colors">
                                <XCircle className="w-6 h-6 text-text-muted hover:text-accent-red" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto p-6 bg-dark-bg flex items-center justify-center min-h-[400px]">
                            {decryptedContent?.type === 'loading' && (
                                <div className="text-center">
                                    <div className="animate-spin w-10 h-10 border-4 border-accent-purple border-t-transparent rounded-full mx-auto mb-4"></div>
                                    <p className="font-bold text-text-secondary">Decrypting & Verifying...</p>
                                </div>
                            )}

                            {decryptedContent?.type === 'error' && (
                                <div className="text-accent-red font-bold bg-accent-red/10 border border-accent-red/20 p-4 rounded-xl">
                                    {decryptedContent.message}
                                </div>
                            )}

                            {decryptedContent?.type === 'content' && (
                                <>
                                    {decryptedContent.mimeType.startsWith('image/') ? (
                                        <img src={decryptedContent.url} className="max-w-full max-h-full rounded shadow-lg" alt="Decrypted Content" />
                                    ) : decryptedContent.mimeType === 'application/pdf' ? (
                                        <iframe src={decryptedContent.url} className="w-full h-full min-h-[600px] rounded shadow-lg" title="Document PDF"></iframe>
                                    ) : (
                                        <iframe src={decryptedContent.url} className="w-full h-full min-h-[500px] bg-white p-4 rounded shadow-lg font-mono"></iframe>
                                    )}
                                </>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}

            {/* My Documents Section */}
            <section className="glass-panel p-8">
                <div className="section-header">
                    <div className="icon-container">
                        <FileText className="w-8 h-8 text-accent-cyan" />
                    </div>
                    <div className="flex-1">
                        <h2 className="text-2xl font-bold text-accent-cyan">My Secure Vault</h2>
                        <p className="text-xs text-text-muted">Click on any document to decrypt & view it.</p>
                    </div>
                </div>

                {documents.length === 0 ? (
                    <div className="empty-state">
                        <p className="text-text-secondary font-medium">No documents secured yet.</p>
                        <p className="text-sm text-text-muted mt-1">Upload your first identity document below.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {documents.map(doc => {
                            const verifiedText = getVerificationStatus(doc.id);
                            return (
                                <motion.div
                                    key={doc.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    whileHover={{ y: -5, scale: 1.02 }}
                                    onClick={() => handleView(doc)}
                                    className="dark-card p-5 relative overflow-hidden group cursor-pointer"
                                >
                                    {/* Encrypted Badge */}
                                    <div className="absolute top-0 right-0 bg-accent-green text-black text-[10px] font-bold px-3 py-1 rounded-bl-xl flex items-center gap-1 shadow-sm z-10">
                                        <CheckCircle className="w-3 h-3" /> AES-256
                                    </div>

                                    <div className="absolute inset-0 bg-accent-cyan/0 group-hover:bg-accent-cyan/5 transition-colors duration-300"></div>

                                    <div className="mb-3 relative z-10">
                                        {doc.category === 'passport' && <span className="text-4xl filter drop-shadow-sm">🛂</span>}
                                        {doc.category === 'drivers_license' && <span className="text-4xl filter drop-shadow-sm">🪪</span>}
                                        {doc.category === 'pan_card' && <span className="text-4xl filter drop-shadow-sm">💳</span>}
                                        {doc.category === 'voter_id' && <span className="text-4xl filter drop-shadow-sm">🗳️</span>}
                                    </div>

                                    <h3 className="font-bold text-text-primary text-lg truncate pr-2 relative z-10">{doc.filename}</h3>
                                    <p className="text-xs text-accent-purple font-bold uppercase tracking-wider mb-2 relative z-10">{doc.category.replace('_', ' ')}</p>
                                    <p className="text-[10px] text-text-muted font-mono break-all line-clamp-1 mb-3 relative z-10">ID: {doc.id}</p>

                                    {verifiedText && (
                                        <div className="mt-3 bg-accent-blue/10 text-accent-blue text-xs px-3 py-2 rounded-lg flex items-center gap-2 border border-accent-blue/20 font-bold relative z-10">
                                            <Shield className="w-4 h-4" /> {verifiedText}
                                        </div>
                                    )}

                                    <div className="mt-4 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <span className="text-xs font-bold text-accent-cyan flex items-center gap-1">
                                            <Eye className="w-3 h-3" /> View Content
                                        </span>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Upload Section */}
            <section className="glass-panel p-8">
                <div className="section-header">
                    <div className="icon-container">
                        <Upload className="w-8 h-8 text-accent-purple" />
                    </div>
                    <h2 className="text-2xl font-bold text-accent-purple">Upload Identity Document</h2>
                </div>

                <form onSubmit={handleUpload} className="flex gap-6 items-end">
                    <div className="flex-1">
                        <label className="block text-sm font-bold text-text-secondary mb-2">Select Document</label>
                        <div className="flex items-center gap-4">
                            {/* Hidden File Input + Custom Button */}
                            <label className="glass-button bg-dark-elevated text-accent-purple cursor-pointer hover:bg-dark-card transition-colors px-6 py-3 border-dashed border-2 border-accent-purple/30">
                                <Upload className="w-5 h-5" />
                                <span className="font-bold">{uploadData.file ? 'Replace File' : 'Choose File'}</span>
                                <input
                                    type="file"
                                    onChange={e => setUploadData({ ...uploadData, file: e.target.files[0] })}
                                    className="hidden"
                                    required
                                />
                            </label>
                            <div className="flex-1 bg-dark-card px-4 py-3 rounded-xl border border-dark-border text-sm text-text-muted italic">
                                {uploadData.file ? uploadData.file.name : "No file selected..."}
                            </div>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-text-secondary mb-2">Document Type</label>
                        <select onChange={e => setUploadData({ ...uploadData, category: e.target.value })} className="glass-input min-w-[200px] cursor-pointer">
                            <option value="passport">Passport</option>
                            <option value="drivers_license">Driver's License</option>
                            <option value="pan_card">PAN Card</option>
                            <option value="voter_id">Voter ID</option>
                        </select>
                    </div>
                    <button disabled={loading || !uploadData.file} className="glass-button bg-accent-purple text-white hover:bg-accent-purple/90 disabled:opacity-50 disabled:cursor-not-allowed px-8">
                        {loading ? 'Encrypting...' : 'Upload & Encrypt'}
                    </button>
                </form>
            </section>

            {/* Access Requests Section */}
            <section className="glass-panel p-8">
                <div className="section-header">
                    <div className="icon-container">
                        <Shield className="w-8 h-8 text-accent-orange" />
                    </div>
                    <h2 className="text-2xl font-bold text-accent-orange">Incoming Access Requests</h2>
                </div>

                {requests.length === 0 ? (
                    <p className="text-text-muted italic">No pending requests at the moment.</p>
                ) : (
                    <div className="space-y-4">
                        {requests.map(req => (
                            <motion.div
                                key={req.id}
                                initial={{ x: -10, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                className="flex items-center justify-between dark-card p-5"
                            >
                                <div>
                                    <p className="font-bold text-text-primary text-lg">Verifier: <span className="text-accent-blue">{req.verifier_username || req.verifier_id}</span></p>
                                    <p className="text-sm text-text-secondary">Requesting Access to: <span className="font-bold text-accent-purple uppercase">{req.document_category ? req.document_category.replace('_', ' ') : 'Document'}</span></p>
                                    <div className="mt-2">
                                        <span className={`status-badge ${req.status === 'PENDING' ? 'pending' : 'approved'}`}>
                                            {req.status}
                                        </span>
                                    </div>
                                </div>
                                {req.status === 'PENDING' && (
                                    <button onClick={() => handleApprove(req.id)} className="glass-button bg-accent-green text-black text-sm hover:bg-accent-green/90">
                                        <CheckCircle className="w-4 h-4" /> Approve & Share Key
                                    </button>
                                )}
                            </motion.div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default CitizenDashboard;
