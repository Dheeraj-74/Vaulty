import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, Lock, Unlock, FileCheck, XCircle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const VerifierDashboard = () => {
    // Search State
    const [searchParams, setSearchParams] = useState({ username: '', category: 'passport' });
    const [foundDoc, setFoundDoc] = useState(null);

    // Shared Docs State
    const [sharedDocs, setSharedDocs] = useState([]);
    const [myLogs, setMyLogs] = useState([]);

    // Viewer State (Inline)
    const [viewingDocId, setViewingDocId] = useState(null);
    const [decryptedContent, setDecryptedContent] = useState(null);
    const [verificationResult, setVerificationResult] = useState(null);

    useEffect(() => {
        fetchSharedDocs();
    }, []);

    const fetchSharedDocs = async () => {
        try {
            const res = await api.get('/documents/shared-with-me');
            setSharedDocs(res.data);

            // Also fetch my activity logs to check what I've verified
            const logRes = await api.get('/documents/my-logs');
            setMyLogs(logRes.data);

        } catch (err) {
            console.error("Failed to fetch shared docs", err);
        }
    };

    // Check if I have verified this doc
    const isVerifiedByMe = (docId) => {
        return myLogs.some(l => l.document_id === docId && l.action === 'VERIFIED_BY_ME');
    }

    const handleSearch = async (e) => {
        e.preventDefault();
        setFoundDoc(null);
        try {
            const res = await api.post('/documents/search', searchParams);
            setFoundDoc(res.data);
        } catch (err) {
            alert("Document not found!");
        }
    };

    const handleRequestAccess = async () => {
        if (!foundDoc) return;
        try {
            await api.post(`/documents/request-access/${foundDoc.id}`);
            alert("Access Request Sent! Please ask Citizen to approve.");
            setFoundDoc(null); // Reset search result
        } catch (err) {
            alert("Request Failed.");
        }
    };

    const handleDecrypt = async (docId, filename) => {
        // Toggle: if clicking same doc, close it
        if (viewingDocId === docId) {
            setViewingDocId(null);
            setDecryptedContent(null);
            setVerificationResult(null);
            return;
        }

        try {
            setViewingDocId(docId);
            setVerificationResult(null);
            setDecryptedContent({ type: 'loading' });

            // Request as Blob
            const res = await api.get(`/documents/view/${docId}`, { responseType: 'blob' });

            // Robust MIME type detection
            const extension = filename.split('.').pop().toLowerCase();
            let mimeType = 'text/plain';
            if (['png', 'jpg', 'jpeg', 'gif'].includes(extension)) mimeType = 'image/' + (extension === 'jpg' ? 'jpeg' : extension);
            if (extension === 'pdf') mimeType = 'application/pdf';

            // Create Object URL
            const url = window.URL.createObjectURL(new Blob([res.data], { type: mimeType }));
            setDecryptedContent({ type: 'content', url, mimeType, filename });
        } catch (err) {
            console.error("Decrypt Error", err);
            let message = "Decryption Failed or Access Denied";
            // Try to read error blob
            if (err.response && err.response.data instanceof Blob) {
                try {
                    const text = await err.response.data.text();
                    const json = JSON.parse(text);
                    if (json.detail) message = json.detail;
                } catch (e) { /* ignore */ }
            }
            setDecryptedContent({ type: 'error', message });
        }
    };

    const handleVerifyParams = async (docId) => {
        try {
            const res = await api.get(`/documents/verify-signature/${docId}`);
            setVerificationResult(res.data);

            // Refresh logs to show the new "Verified" badge instantly
            const logRes = await api.get('/documents/my-logs');
            setMyLogs(logRes.data);

        } catch (err) {
            alert("Verification Failed");
        }
    }

    return (
        <div className="space-y-8">
            {/* 1. Search Section */}
            <section className="glass-panel p-8">
                <div className="section-header">
                    <div className="icon-container">
                        <Search className="w-8 h-8 text-accent-blue" />
                    </div>
                    <h2 className="text-2xl font-bold text-accent-blue">Find Citizen Documents</h2>
                </div>

                <form onSubmit={handleSearch} className="flex gap-6 items-end">
                    <div className="flex-1">
                        <label className="block text-sm font-bold text-text-secondary mb-2">Citizen Username</label>
                        <input
                            placeholder="e.g. alice"
                            value={searchParams.username}
                            onChange={e => setSearchParams({ ...searchParams, username: e.target.value })}
                            className="glass-input text-lg"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-text-secondary mb-2">Category</label>
                        <select
                            value={searchParams.category}
                            onChange={e => setSearchParams({ ...searchParams, category: e.target.value })}
                            className="glass-input text-lg min-w-[200px]"
                        >
                            <option value="passport">Passport</option>
                            <option value="drivers_license">Driver's License</option>
                            <option value="pan_card">PAN Card</option>
                            <option value="voter_id">Voter ID</option>
                        </select>
                    </div>
                    <button className="glass-button bg-accent-blue text-black hover:bg-accent-blue/90 px-8 text-lg">
                        Search
                    </button>
                </form>

                {foundDoc && (
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mt-8 dark-card p-6 flex justify-between items-center">
                        <div>
                            <div className="flex items-center gap-3">
                                <span className="text-3xl">📄</span>
                                <div>
                                    <p className="font-bold text-text-primary text-xl">{foundDoc.category} <span className="text-text-muted font-normal">({foundDoc.filename})</span></p>
                                    <p className="text-xs font-mono text-text-muted mt-1">ID: {foundDoc.id}</p>
                                </div>
                            </div>
                        </div>
                        <button onClick={handleRequestAccess} className="glass-button bg-accent-purple text-black hover:bg-accent-purple/90">
                            Request Access
                        </button>
                    </motion.div>
                )}
            </section>

            {/* 2. Shared Documents List (Replaces Manual ID Entry) */}
            <section className="glass-panel p-8">
                <div className="section-header">
                    <div className="icon-container">
                        <Unlock className="w-8 h-8 text-accent-green" />
                    </div>
                    <h2 className="text-2xl font-bold text-accent-green">Secure Access Vault</h2>
                </div>

                {sharedDocs.length === 0 ? (
                    <div className="empty-state">
                        <p className="text-text-secondary font-medium text-lg">No documents shared with you yet.</p>
                        <p className="text-sm text-text-muted">Use search above to request access from citizens.</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {sharedDocs.map(doc => {
                            const verified = isVerifiedByMe(doc.document_id);
                            return (
                                <div key={doc.document_id} className="dark-card p-6">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-accent-blue/20 rounded-xl flex items-center justify-center text-2xl border border-accent-blue/30">
                                                📝
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-text-primary text-lg flex items-center gap-3">
                                                    {doc.category}
                                                    <span className="text-xs font-bold text-accent-blue bg-accent-blue/10 px-3 py-1 rounded-full border border-accent-blue/20">
                                                        Owner: {doc.owner_username}
                                                    </span>
                                                    {verified && <span className="bg-accent-green/15 text-accent-green text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-accent-green/30"><CheckCircle className="w-4 h-4" /> Verified</span>}
                                                </h3>
                                                <p className="text-xs text-text-muted font-mono mt-1">Ref: {doc.document_id}</p>
                                            </div>
                                        </div>
                                        <div className={`flex gap-3 ${verified ? 'justify-end' : ''}`}>
                                            <button onClick={() => handleDecrypt(doc.document_id, doc.filename)} className="glass-button bg-accent-green text-black text-sm hover:bg-accent-green/90">
                                                <EyeIcon /> View Content
                                            </button>
                                            {!verified && (
                                                <button onClick={() => handleVerifyParams(doc.document_id)} className="glass-button text-sm flex items-center gap-1 bg-accent-yellow text-black hover:bg-accent-yellow/90">
                                                    <FileCheckIcon /> Verify Sign
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Inline Viewer for this specific doc */}
                                    {viewingDocId === doc.document_id && (
                                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="border-t border-dark-border pt-6">

                                            {/* Decrypted Content Area */}
                                            {decryptedContent?.type === 'loading' && (
                                                <div className="flex items-center gap-2 text-accent-purple font-bold animate-pulse">
                                                    <Lock className="w-5 h-5" /> Decrypting secure file...
                                                </div>
                                            )}
                                            {decryptedContent?.type === 'error' && <div className="text-accent-red font-bold bg-accent-red/10 border border-accent-red/20 p-3 rounded-lg">{decryptedContent.message}</div>}

                                            {decryptedContent?.type === 'content' && (
                                                <div className="bg-dark-elevated rounded-xl p-4 mb-6 relative border border-dark-border">
                                                    <div className="flex justify-between items-center mb-4 border-b border-dark-border pb-2">
                                                        <span className="text-xs font-bold text-text-muted uppercase tracking-widest">{decryptedContent.mimeType}</span>
                                                        <a href={decryptedContent.url} download={decryptedContent.filename} className="text-xs font-bold text-accent-blue hover:underline flex items-center gap-1">Download Original <ArrowRight className="w-3 h-3" /></a>
                                                    </div>

                                                    {decryptedContent.mimeType.startsWith('image/') ? (
                                                        <img src={decryptedContent.url} alt="Decrypted Evidence" className="max-w-full h-auto rounded-lg shadow-sm mx-auto" />
                                                    ) : decryptedContent.mimeType === 'application/pdf' ? (
                                                        <iframe src={decryptedContent.url} className="w-full h-[500px] border border-dark-border rounded-lg" title="Decrypted PDF"></iframe>
                                                    ) : (
                                                        <iframe src={decryptedContent.url} className="w-full h-64 bg-dark-card border border-dark-border rounded-lg font-mono text-sm p-4"></iframe>
                                                    )}
                                                </div>
                                            )}

                                            {/* Verification Result Area */}
                                            {verificationResult && (
                                                <motion.div
                                                    initial={{ scale: 0.9 }} animate={{ scale: 1 }}
                                                    className={`p-4 rounded-xl border-l-4 flex items-center justify-between ${verificationResult.is_signature_valid ? 'bg-accent-green/10 border-accent-green' : 'bg-accent-red/10 border-accent-red'}`}
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className={`p-2 rounded-full ${verificationResult.is_signature_valid ? 'bg-accent-green/20 text-accent-green' : 'bg-accent-red/20 text-accent-red'}`}>
                                                            {verificationResult.is_signature_valid ? <FileCheck className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                                                        </div>
                                                        <div>
                                                            <p className={`font-bold text-lg ${verificationResult.is_signature_valid ? 'text-accent-green' : 'text-accent-red'}`}>
                                                                {verificationResult.is_signature_valid ? 'Digital Signature Verified' : 'Invalid Signature'}
                                                            </p>
                                                            <p className="text-xs text-text-muted font-mono mt-1">Algorithm: {verificationResult.algorithm}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs font-bold text-text-muted uppercase">Original Owner ID</p>
                                                        <p className="font-mono text-sm text-text-secondary">{verificationResult.owner_id}</p>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </motion.div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};

// Icons helper
const EyeIcon = () => <Eye className="w-4 h-4 inline mr-1" />;
const Eye = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></svg>;

const FileCheckIcon = () => <FileCheck className="w-4 h-4 inline mr-1" />;
const CheckCircle = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>;

export default VerifierDashboard;
