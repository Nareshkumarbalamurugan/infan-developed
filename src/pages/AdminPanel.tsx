import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/card';
import { AdminSidebar } from '../components/AdminSidebar';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { db } from '../lib/firebase'; // Assumes you have a firebase.js exporting db
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';

const ADMIN_EMAIL = 'nareshkumarbalamurugan@gmail.com';

const navItems = [
    { label: 'Dashboard', key: 'dashboard' },
    { label: 'Users', key: 'users' },
    { label: 'Payments', key: 'payments' },
    { label: 'Content', key: 'content' },
    { label: 'Creators', key: 'creators' },
    { label: 'Logs', key: 'logs' },
];

function DataTable({ columns, data }) {
    return (
        <div className="overflow-x-auto">
            <table className="min-w-full border text-sm">
                <thead>
                    <tr>
                        {columns.map(col => (
                            <th key={col} className="px-3 py-2 border-b bg-gray-100 text-left">{col}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.map((row, i) => (
                        <tr key={i} className="hover:bg-orange-50">
                            {columns.map(col => (
                                <td key={col} className="px-3 py-2 border-b">{String(row[col] ?? '')}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function AdminPanel() {
    const [active, setActive] = useState('dashboard');
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState([]);
    const [payments, setPayments] = useState([]);
    const [contents, setContents] = useState([]);
    const [logs, setLogs] = useState([]);
    const [error, setError] = useState('');
    const [user, setUser] = useState(null);
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [creators, setCreators] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        const auth = getAuth();
        setUser(auth.currentUser);
        if (auth.currentUser && auth.currentUser.email === ADMIN_EMAIL) {
            setIsAdmin(true);
        } else {
            setIsAdmin(false);
        }
        setLoading(false);
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginError('');
        const auth = getAuth();
        try {
            const result = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
            setUser(result.user);
            if (result.user.email === ADMIN_EMAIL) {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
                setLoginError('Access Denied: Admin Only');
            }
        } catch (e) {
            setLoginError(e.message || 'Login failed');
        }
    };

    useEffect(() => {
        if (!isAdmin) return;
        async function fetchData() {
            setError('');
            try {
                if (active === 'users') {
                    // Try to fetch all Auth users from backend
                    try {
                        const res = await fetch('/api/payment/admin/users', {
                            headers: { 'x-admin-email': ADMIN_EMAIL },
                        });
                        if (!res.ok) throw new Error(await res.text());
                        const users = await res.json();
                        setUsers(users);
                    } catch (err) {
                        // Fallback to Firestore users collection
                        const q = query(collection(db, 'users'), limit(100));
                        const snap = await getDocs(q);
                        setUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                    }
                } else if (active === 'payments') {
                    const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(100));
                    const snap = await getDocs(q);
                    setPayments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                } else if (active === 'content') {
                    const q = query(collection(db, 'contents'), limit(100));
                    const snap = await getDocs(q);
                    setContents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                } else if (active === 'creators') {
                    // Try to fetch creators collection
                    try {
                        const q = query(collection(db, 'creators'), limit(100));
                        const snap = await getDocs(q);
                        setCreators(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                    } catch (err) {
                        setCreators([]);
                    }
                } else if (active === 'logs') {
                    const q = query(collection(db, 'orderMeta'), orderBy('createdAt', 'desc'), limit(50));
                    const snap = await getDocs(q);
                    setLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                }
            } catch (e) {
                setError('Failed to fetch data: ' + (e.message || e));
            }
        }
        fetchData();
        // eslint-disable-next-line
    }, [active, isAdmin]);

    if (loading) return <div className="p-8 text-center">Loading...</div>;
    if (!user) return (
        <div className="p-8 text-center max-w-xs mx-auto">
            <h2 className="text-xl font-bold mb-4">Admin Login</h2>
            <form onSubmit={handleLogin} className="space-y-4">
                <input
                    type="email"
                    placeholder="Email"
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    className="w-full px-4 py-2 border rounded"
                    required
                />
                <input
                    type="password"
                    placeholder="Password"
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    className="w-full px-4 py-2 border rounded"
                    required
                />
                <button
                    type="submit"
                    className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded font-semibold shadow w-full"
                >
                    Login
                </button>
                {loginError && <div className="text-red-600 text-sm mt-2">{loginError}</div>}
            </form>
        </div>
    );
    if (!isAdmin) return <div className="p-8 text-center text-red-600 font-bold">Access Denied: Admin Only</div>;

    return (
        <div className="flex min-h-screen bg-gray-50">
            <AdminSidebar items={navItems} active={active} onSelect={setActive} />
            <main className="flex-1 p-6">
                {active === 'dashboard' && (
                    <Card className="max-w-xl mx-auto mt-8">
                        <CardContent className="p-8 text-center">
                            <h1 className="text-2xl font-bold mb-2">Admin Dashboard</h1>
                            <p className="text-gray-600">Welcome, Admin! Use the sidebar to manage users, payments, content, and more.</p>
                        </CardContent>
                    </Card>
                )}
                {active === 'users' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Users</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['uid', 'email', 'displayName', 'disabled']} data={users} />
                    </div>
                )}
                {active === 'payments' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Payments</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'viewerId', 'creatorId', 'contentId', 'amount', 'paymentStatus', 'createdAt']} data={payments} />
                    </div>
                )}
                {active === 'content' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Content</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'title', 'creatorId', 'price']} data={contents} />
                    </div>
                )}
                {active === 'creators' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Creators</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'email', 'displayName']} data={creators} />
                    </div>
                )}
                {active === 'logs' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">OrderMeta Logs</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'contentId', 'creatorId', 'viewerEmail', 'createdAt']} data={logs} />
                    </div>
                )}
            </main>
        </div>
    );
} 