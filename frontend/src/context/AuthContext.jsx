import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';
import { jwtDecode } from "jwt-decode"; // We might need this, or just rely on /me endpoint if we add one.
// Actually, backend returns role in token? No, backend returns generic access token.
// Ideally backend should return user info in token or separate endpoint.
// For now, let's decode token if it has "sub". 
// Wait, I didn't install jwt-decode. I'll just store token and maybe username for now.
// Or even better: Add a /users/me endpoint to backend later. For now, trust the login response.

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUser = async () => {
            if (token) {
                try {
                    const { data } = await api.get('/users/me');
                    setUser(data);
                } catch (error) {
                    console.error("Failed to fetch user profile", error);
                    localStorage.removeItem('token');
                    setToken(null);
                    setUser(null);
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        };
        fetchUser();
    }, [token]);

    const loginStep1 = async (username, password) => {
        try {
            await api.post('/auth/request-otp', { username, password });
            return { success: true };
        } catch (error) {
            console.error("Login Step 1 Failed", error);
            return { success: false, message: error.response?.data?.detail || "Credentials failed" };
        }
    };

    const loginStep2 = async (username, otp) => {
        try {
            // OAuth2PasswordRequestForm expects form-data
            const formData = new FormData();
            formData.append('username', username);
            formData.append('password', otp); // OTP acts as password here

            const response = await api.post('/token', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const { access_token } = response.data;
            localStorage.setItem('token', access_token);
            setToken(access_token);
            setUser({ username });
            return { success: true };
        } catch (error) {
            console.error("Login Step 2 Failed", error);
            return { success: false, message: error.response?.data?.detail || "OTP Validation failed" };
        }
    };

    const register = async (username, email, password, role) => {
        try {
            await api.post('/register', { username, email, password, role });
            return { success: true };
        } catch (error) {
            return { success: false, message: error.response?.data?.detail || "Registration failed" };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, loginStep1, loginStep2, logout, register }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
