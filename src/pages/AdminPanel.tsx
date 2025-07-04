import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { db } from '../lib/firebase';
import { collection, getDocs, query, orderBy, limit, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

const ADMIN_EMAIL = 'nareshkumarbalamurugan@gmail.com';

const NAV = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'payments', label: 'Payments' },
    { key: 'content', label: 'Content' },
    { key: 'creators', label: 'Creators' },
    { key: 'logs', label: 'Logs' },
    { key: 'withdrawals', label: 'Withdrawals' },
];

function formatCell(val) {
    if (!val) return '';
    if (typeof val === 'object') {
        if (typeof val.toDate === 'function') {
            return val.toDate().toLocaleString();
        } else if (val instanceof Date) {
            return val.toLocaleString();
        }
    }
    return String(val);
}

function SimpleTable({ columns, data, actionCol, actionRender }) {
    return (
        <div className="overflow-x-auto bg-white rounded-xl shadow p-4">
            <table className="min-w-full border text-sm">
                <thead>
                    <tr>
                        {columns.map(col => (
                            <th key={col} className="px-3 py-2 border-b bg-gray-100 text-left">{col}</th>
                        ))}
                        {actionCol && <th className="px-3 py-2 border-b bg-gray-100 text-left">{actionCol}</th>}
                    </tr>
                </thead>
                <tbody>
                    {data.length === 0 ? (
                        <tr><td colSpan={columns.length + (actionCol ? 1 : 0)} className="text-center text-gray-400 py-8">No data found.</td></tr>
                    ) : data.map((row, i) => (
                        <tr key={i} className="hover:bg-orange-50">
                            {columns.map(col => (
                                <td key={col} className="px-3 py-2 border-b">{formatCell(row[col])}</td>
                            ))}
                            {actionCol && <td className="px-3 py-2 border-b">{actionRender(row)}</td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function AdminPanel() {
    const [active, setActive] = useState('dashboard');
    const [user, setUser] = useState(null);
    const [authLoaded, setAuthLoaded] = useState(false);
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState([]);
    const [stats, setStats] = useState(null);
    const navigate = useNavigate();
    const [updatingId, setUpdatingId] = useState(null);

    useEffect(() => {
        // Listen for auth state changes
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            setUser(firebaseUser);
            setAuthLoaded(true);
        });
        return () => unsubscribe();
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginError('');
        try {
            const result = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
            setUser(result.user);
        } catch (e) {
            setLoginError(e.message || 'Login failed');
        }
    };

    useEffect(() => {
        if (!user || user.email !== ADMIN_EMAIL) return;
        setError('');
        setLoading(true);
        async function fetchData() {
            try {
                if (active === 'dashboard') {
                    // Simple stats
                    const usersSnap = await getDocs(collection(db, 'users'));
                    const paymentsSnap = await getDocs(collection(db, 'payments'));
                    const unlocksSnap = await getDocs(collection(db, 'unlocks'));
                    setStats({
                        users: usersSnap.size,
                        payments: paymentsSnap.size,
                        unlocks: unlocksSnap.size,
                    });
                    setData([]);
                } else if (active === 'payments') {
                    const snap = await getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(100)));
                    setData(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                } else if (active === 'content') {
                    const snap = await getDocs(query(collection(db, 'contents'), limit(100)));
                    setData(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                } else if (active === 'creators') {
                    const snap = await getDocs(query(collection(db, 'creators'), limit(100)));
                    setData(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                } else if (active === 'logs') {
                    const snap = await getDocs(query(collection(db, 'orderMeta'), orderBy('createdAt', 'desc'), limit(50)));
                    setData(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                } else if (active === 'withdrawals') {
                    const snap = await getDocs(query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc'), limit(100)));
                    setData(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                }
            } catch (e) {
                setError('Failed to fetch data: ' + (e.message || e));
                setData([]);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [active, user]);

    // Add mark as paid handler (calls backend endpoint to update wallet and status)
    async function markAsPaid(row) {
        setUpdatingId(row.id);
        try {
            const res = await fetch('/api/admin/withdrawals/payment-done', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-admin-email': ADMIN_EMAIL,
                },
                body: JSON.stringify({ id: row.id })
            });
            if (!res.ok) throw new Error(await res.text());
            // Refresh data
            const snap = await getDocs(query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc'), limit(100)));
            setData(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        } catch (e) {
            alert('Failed to mark as paid: ' + (e.message || e));
        } finally {
            setUpdatingId(null);
        }
    }

    if (!authLoaded) return <div className="flex items-center justify-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div></div>;

    if (!user || user.email !== ADMIN_EMAIL) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-orange-50">
                <form onSubmit={handleLogin} className="bg-white p-8 rounded-xl shadow-xl w-80 space-y-4">
                    <h2 className="text-2xl font-bold text-orange-600 mb-2">Admin Login</h2>
                    <input type="email" placeholder="Admin Email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="w-full border rounded px-3 py-2" required />
                    <input type="password" placeholder="Password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} className="w-full border rounded px-3 py-2" required />
                    {loginError && <div className="text-red-600 text-sm">{loginError}</div>}
                    <button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 rounded transition">Login</button>
                </form>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-gradient-to-br from-white to-orange-50">
            {/* Sidebar */}
            <aside className="hidden md:flex flex-col w-64 min-h-screen px-4 py-8 bg-white/90 border-r shadow-xl">
                <div className="text-2xl font-bold mb-8 text-orange-600 tracking-tight">INFAN Admin</div>
                <nav className="flex-1 space-y-2">
                    {NAV.map(item => (
                        <button
                            key={item.key}
                            className={`w-full px-4 py-2 rounded-lg text-left font-medium transition-colors ${active === item.key ? 'bg-orange-100 text-orange-600' : 'hover:bg-orange-50 text-gray-700'}`}
                            onClick={() => setActive(item.key)}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>
                <div className="mt-8 text-xs text-gray-400">&copy; {new Date().getFullYear()} INFAN</div>
            </aside>
            {/* Main Content */}
            <main className="flex-1 p-4 md:p-8">
                <h1 className="text-2xl font-bold mb-6 text-orange-600">{NAV.find(n => n.key === active)?.label}</h1>
                {error && <div className="text-red-600 mb-4">{error}</div>}
                {active === 'dashboard' && stats && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
                            <div className="text-2xl font-bold">{stats.users}</div>
                            <div className="text-gray-500">Total Users</div>
                        </div>
                        <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
                            <div className="text-2xl font-bold">{stats.payments}</div>
                            <div className="text-gray-500">Total Payments</div>
                        </div>
                        <div className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
                            <div className="text-2xl font-bold">{stats.unlocks}</div>
                            <div className="text-gray-500">Total Unlocks</div>
                        </div>
                    </div>
                )}
                {active !== 'dashboard' && (
                    active === 'withdrawals' ? (
                        <SimpleTable
                            columns={data.length > 0 ? Object.keys(data[0]) : ['No data']}
                            data={data}
                            actionCol="Action"
                            actionRender={row => (
                                <button
                                    className="px-3 py-1 bg-orange-500 text-white rounded disabled:opacity-50"
                                    onClick={() => markAsPaid(row)}
                                    disabled={updatingId === row.id}
                                >{updatingId === row.id ? 'Updating...' : 'Mark as Paid'}</button>
                            )}
                        />
                    ) : (
                        <SimpleTable
                            columns={data.length > 0 ? Object.keys(data[0]) : ['No data']}
                            data={data}
                            actionCol={null}
                            actionRender={() => null}
                        />
                    )
                )}
            </main>
        </div>
    );
} 