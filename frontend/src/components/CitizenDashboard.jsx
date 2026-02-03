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
                        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
                    >
                        <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                <Eye className="w-5 h-5 text-deep-blue" />
                                {viewingDoc.filename}
                            </h3>
                            <button onClick={() => setViewingDoc(null)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                                <XCircle className="w-6 h-6 text-gray-400" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto p-6 bg-gray-100 flex items-center justify-center min-h-[400px]">
                            {decryptedContent?.type === 'loading' && (
                                <div className="text-center">
                                    <div className="animate-spin w-10 h-10 border-4 border-deep-blue border-t-transparent rounded-full mx-auto mb-4"></div>
                                    <p className="font-bold text-gray-500">Decrypting & Verifying...</p>
                                </div>
                            )}

                            {decryptedContent?.type === 'error' && (
                                <div className="text-red-500 font-bold bg-red-100 p-4 rounded-xl">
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
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-white/50 rounded-full shadow-sm">
                        <FileText className="w-8 h-8 text-deep-cyan" />
                    </div>
                    <div className="flex-1">
                        <h2 className="text-2xl font-bold text-deep-cyan">My Secure Vault</h2>
                        <p className="text-xs text-gray-500">Click on any document to decrypt & view it.</p>
                    </div>
                </div>

                {documents.length === 0 ? (
                    <div className="text-center p-10 bg-white/30 rounded-2xl border border-dashed border-gray-300">
                        <p className="text-gray-500 font-medium">No documents secured yet.</p>
                        <p className="text-sm text-gray-400 mt-1">Upload your first identity document below.</p>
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
                                    className="bg-white/60 p-5 rounded-2xl border border-white shadow-lg transition-all relative overflow-hidden group cursor-pointer hover:bg-white/80 hover:shadow-xl"
                                >
                                    {/* Encrypted Badge */}
                                    <div className="absolute top-0 right-0 bg-deep-green text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl flex items-center gap-1 shadow-sm z-10">
                                        <CheckCircle className="w-3 h-3" /> AES-256
                                    </div>

                                    <div className="absolute inset-0 bg-deep-cyan/0 group-hover:bg-deep-cyan/5 transition-colors duration-300"></div>

                                    <div className="mb-3 relative z-10">
                                        {doc.category === 'passport' && <span className="text-4xl filter drop-shadow-sm">🛂</span>}
                                        {doc.category === 'drivers_license' && <span className="text-4xl filter drop-shadow-sm">🪪</span>}
                                        {doc.category === 'pan_card' && <span className="text-4xl filter drop-shadow-sm">💳</span>}
                                        {doc.category === 'voter_id' && <span className="text-4xl filter drop-shadow-sm">🗳️</span>}
                                    </div>

                                    <h3 className="font-bold text-gray-800 text-lg truncate pr-2 relative z-10">{doc.filename}</h3>
                                    <p className="text-xs text-deep-blue font-bold uppercase tracking-wider mb-2 relative z-10">{doc.category.replace('_', ' ')}</p>
                                    <p className="text-[10px] text-gray-400 font-mono break-all line-clamp-1 mb-3 relative z-10">ID: {doc.id}</p>

                                    {verifiedText && (
                                        <div className="mt-3 bg-deep-blue/10 text-deep-blue text-xs px-3 py-2 rounded-lg flex items-center gap-2 border border-deep-blue/20 font-bold relative z-10">
                                            <Shield className="w-4 h-4" /> {verifiedText}
                                        </div>
                                    )}

                                    <div className="mt-4 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <span className="text-xs font-bold text-deep-cyan flex items-center gap-1">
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
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-white/50 rounded-full shadow-sm">
                        <Upload className="w-8 h-8 text-deep-purple" />
                    </div>
                    <h2 className="text-2xl font-bold text-deep-purple">Upload Identity Document</h2>
                </div>

                <form onSubmit={handleUpload} className="flex gap-6 items-end">
                    <div className="flex-1">
                        <label className="block text-sm font-bold text-gray-600 mb-2">Select Document</label>
                        <div className="flex items-center gap-4">
                            {/* Hidden File Input + Custom Button */}
                            <label className="glass-button bg-white text-deep-purple cursor-pointer hover:bg-purple-50 transition-colors px-6 py-3 border-dashed border-2 border-deep-purple/30">
                                <Upload className="w-5 h-5" />
                                <span className="font-bold">{uploadData.file ? 'Replace File' : 'Choose File'}</span>
                                <input
                                    type="file"
                                    onChange={e => setUploadData({ ...uploadData, file: e.target.files[0] })}
                                    className="hidden"
                                    required
                                />
                            </label>
                            <div className="flex-1 bg-white/40 px-4 py-3 rounded-xl border border-white/50 text-sm text-gray-600 italic">
                                {uploadData.file ? uploadData.file.name : "No file selected..."}
                            </div>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-600 mb-2">Document Type</label>
                        <select onChange={e => setUploadData({ ...uploadData, category: e.target.value })} className="glass-input min-w-[200px] cursor-pointer">
                            <option value="passport">Passport</option>
                            <option value="drivers_license">Driver's License</option>
                            <option value="pan_card">PAN Card</option>
                            <option value="voter_id">Voter ID</option>
                        </select>
                    </div>
                    <button disabled={loading || !uploadData.file} className="glass-button bg-deep-purple text-white hover:bg-deep-purple/90 shadow-purple-300/50 disabled:opacity-50 disabled:cursor-not-allowed px-8">
                        {loading ? 'Encrypting...' : 'Upload & Encrypt'}
                    </button>
                </form>
            </section>

            {/* Access Requests Section */}
            <section className="glass-panel p-8">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-white/50 rounded-full shadow-sm">
                        <Shield className="w-8 h-8 text-deep-orange" />
                    </div>
                    <h2 className="text-2xl font-bold text-deep-orange">Incoming Access Requests</h2>
                </div>

                {requests.length === 0 ? (
                    <p className="text-gray-400 italic">No pending requests at the moment.</p>
                ) : (
                    <div className="space-y-4">
                        {requests.map(req => (
                            <motion.div
                                key={req.id}
                                initial={{ x: -10, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                className="flex items-center justify-between bg-white/60 p-5 rounded-2xl border border-white shadow-sm"
                            >
                                <div>
                                    <p className="font-bold text-gray-800 text-lg">Verifier: <span className="text-deep-blue">{req.verifier_username || req.verifier_id}</span></p>
                                    <p className="text-sm text-gray-500">Requesting Access to: <span className="font-bold text-deep-purple uppercase">{req.document_category ? req.document_category.replace('_', ' ') : 'Document'}</span></p>
                                    <div className="mt-2">
                                        <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide shadow-sm ${req.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                                            {req.status}
                                        </span>
                                    </div>
                                </div>
                                {req.status === 'PENDING' && (
                                    <button onClick={() => handleApprove(req.id)} className="glass-button bg-deep-green text-white text-sm hover:bg-deep-green/90 shadow-green-200/50">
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
