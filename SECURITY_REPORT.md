# Vaulty Security Analysis Report

## 1. Access Control Policy Definition
Vaulty implements a **Role-Based Access Control (RBAC)** model combined with an **Access Control List (ACL)** strategy for document sharing.

### Subjects
- **Citizen (Owner)**: Can upload documents, view own documents, approve/reject access requests.
- **Verifier (Requester)**: Can request access to documents, view shared documents (after approval).
- **Admin**: Can view system-wide audit logs for security monitoring.

### Objects
- **Identity Documents**: Protected resources requiring high confidentiality and integrity.
- **Access Requests**: Objects managing the permission state between Subjects and Documents.

### Access Control Matrix
| Subject | Action | Object | Condition |
| :--- | :--- | :--- | :--- |
| **Citizen** | Upload | Document | Always Allowed for authenticated Citizen |
| **Citizen** | Approve/Reject | AccessRequest | Must be the Owner of the linked Document |
| **Verifier** | Request | Document | Allowed if Document exists |
| **Verifier** | View/Decrypt | Document | Allowed ONLY if AccessRequest is APPROVED |
| **Admin** | View | AuditLog | Always Allowed |

---

## 2. Security Levels & Risks

### Risk Analysis
- **Unauthorize Access**: High Risk. Mitigated by RBAC and AES Encryption. Even if DB is leaked, files are encrypted.
- **Man-in-the-Middle (MitM)**: Medium Risk. Mitigated by using HTTPS (recommended for prod) and RSA-encrypted Key Exchange which prevents key interception.
- **Data Tampering**: High Risk. Mitigated by Digital Signatures (RSA) and Hash Verification (SHA-256).

---

## 3. Possible Attacks & Defenses

| Attack Vector | Vulnerability | Defense Implemented |
| :--- | :--- | :--- |
| **Brute Force** | Password guessing | **Argon2 Hashing** (Slow hash) + Login Failure Logging |
| **SQL Injection** | Malicious input | **SQLAlchemy ORM** (Parameterized queries) |
| **Packet Sniffing** | Key interception | **RSA Encryption** (Keys are never sent in plain text during exchange) |
| **Replay Attack** | Reusing old tokens | **JWT Expiry** + Nonce in AES-GCM |
| **Privilege Escalation**| Role manipulation | Server-side Role checks (`dependencies.py`) |

---

## 4. Encoding vs Encryption
- **Encoding**: We use **Base64** to transport binary keys/signatures safely in JSON, and **QR Codes** to encode MFA secrets for mobile apps. This is *NOT* for security, but for usability/compatibility.
- **Encryption**: We use **AES-256** and **RSA-2048** to confidentiality. This *IS* for security.
