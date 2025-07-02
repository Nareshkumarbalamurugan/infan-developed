import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/card';
import { AdminSidebar } from '../components/AdminSidebar';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { db } from '../lib/firebase'; // Assumes you have a firebase.js exporting db
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';

const ADMIN_EMAIL = 'nareshkumarbalamurugan@gmail.com';
const ADMIN_API = '/api/admin';

const navItems = [
    { label: 'Dashboard', key: 'dashboard' },
    { label: 'Users', key: 'users' },
    { label: 'Payments', key: 'payments' },
    { label: 'Content', key: 'content' },
    { label: 'Creators', key: 'creators' },
    { label: 'Logs', key: 'logs' },
    { label: 'Withdrawals', key: 'withdrawals' },
];

// Enhanced DataTable with search, filter, pagination, row actions, and export
function DataTable({ columns, data, searchKey, filters = [], actions = [], exportable = false, pageSize = 20 }) {
    const [search, setSearch] = useState('');
    const [filterValues, setFilterValues] = useState({});
    const [page, setPage] = useState(1);
    const [csvUrl, setCsvUrl] = useState('');

    // Filtering
    let filtered = data;
    if (searchKey && search) {
        filtered = filtered.filter(row => String(row[searchKey] || '').toLowerCase().includes(search.toLowerCase()));
    }
    filters.forEach(f => {
        if (filterValues[f.key]) {
            filtered = filtered.filter(row => String(row[f.key]) === String(filterValues[f.key]));
        }
    });
    // Pagination
    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

    // CSV Export
    const handleExport = () => {
        const csv = [columns.join(',')].concat(
            filtered.map(row => columns.map(col => '"' + String(row[col] ?? '').replace(/"/g, '""') + '"').join(','))
        ).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        setCsvUrl(URL.createObjectURL(blob));
    };

    return (
        <div className="overflow-x-auto">
            <div className="flex flex-wrap gap-2 mb-2 items-center">
                {searchKey && (
                    <input
                        className="border px-2 py-1 rounded"
                        placeholder={`Search ${searchKey}`}
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }}
                        style={{ minWidth: 180 }}
                    />
                )}
                {filters.map(f => (
                    <select
                        key={f.key}
                        className="border px-2 py-1 rounded"
                        value={filterValues[f.key] || ''}
                        onChange={e => { setFilterValues(v => ({ ...v, [f.key]: e.target.value })); setPage(1); }}
                    >
                        <option value="">All {f.label}</option>
                        {f.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                ))}
                {exportable && (
                    <>
                        <button className="ml-2 px-3 py-1 bg-orange-500 text-white rounded" onClick={handleExport}>Export CSV</button>
                        {csvUrl && <a href={csvUrl} download="export.csv" className="ml-2 text-blue-600 underline">Download</a>}
                    </>
                )}
            </div>
            <table className="min-w-full border text-sm">
                <thead>
                    <tr>
                        {columns.map(col => (
                            <th key={col} className="px-3 py-2 border-b bg-gray-100 text-left">{col}</th>
                        ))}
                        {actions.length > 0 && <th className="px-3 py-2 border-b bg-gray-100">Actions</th>}
                    </tr>
                </thead>
                <tbody>
                    {paged.map((row, i) => (
                        <tr key={i} className="hover:bg-orange-50">
                            {columns.map(col => (
                                <td key={col} className="px-3 py-2 border-b">{String(row[col] ?? '')}</td>
                            ))}
                            {actions.length > 0 && (
                                <td className="px-3 py-2 border-b">
                                    {actions.map(action => (
                                        (typeof action.render === 'function' ? action.render(row) : true) && (
                                            <button
                                                key={action.label}
                                                className="mr-2 px-2 py-1 rounded text-xs bg-gray-200 hover:bg-orange-200 disabled:opacity-50"
                                                onClick={() => action.onClick(row)}
                                                disabled={action.loading === row.id}
                                            >{action.loading === row.id ? 'Processing...' : action.label}</button>
                                        )
                                    ))}
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
            {totalPages > 1 && (
                <div className="flex gap-2 mt-2 items-center">
                    <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-2 py-1 border rounded">Prev</button>
                    <span>Page {page} of {totalPages}</span>
                    <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-2 py-1 border rounded">Next</button>
                </div>
            )}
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
    const [modal, setModal] = useState({ open: false, type: '', row: null });
    const [stats, setStats] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState('');
    const [actionSuccess, setActionSuccess] = useState('');
    const [withdrawals, setWithdrawals] = useState([]);
    const [withdrawalLoadingId, setWithdrawalLoadingId] = useState(null);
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
                } else if (active === 'withdrawals') {
                    const res = await fetch('/api/admin/withdrawals', { headers: { 'x-admin-email': ADMIN_EMAIL } });
                    if (!res.ok) throw new Error(await res.text());
                    setWithdrawals(await res.json());
                }
            } catch (e) {
                setError('Failed to fetch data: ' + (e.message || e));
            }
        }
        fetchData();
        // eslint-disable-next-line
    }, [active, isAdmin]);

    useEffect(() => {
        if (!isAdmin) return;
        if (active === 'dashboard') {
            fetch('/api/admin/stats', { headers: { 'x-admin-email': ADMIN_EMAIL } })
                .then(res => res.json())
                .then(setStats)
                .catch(() => setStats(null));
        }
    }, [active, isAdmin]);

    // Action handlers
    const handleAction = (type, row) => setModal({ open: true, type, row });
    const closeModal = () => setModal({ open: false, type: '', row: null });

    // Add a function to refresh data for the current tab
    const refreshData = async () => {
        setError('');
        try {
            if (active === 'users') {
                // ... same as before ...
                try {
                    const res = await fetch('/api/payment/admin/users', {
                        headers: { 'x-admin-email': ADMIN_EMAIL },
                    });
                    if (!res.ok) throw new Error(await res.text());
                    const users = await res.json();
                    setUsers(users);
                } catch (err) {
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
            } else if (active === 'withdrawals') {
                const res = await fetch('/api/admin/withdrawals', { headers: { 'x-admin-email': ADMIN_EMAIL } });
                if (!res.ok) throw new Error(await res.text());
                setWithdrawals(await res.json());
            }
        } catch (e) {
            setError('Failed to fetch data: ' + (e.message || e));
        }
    };

    // Add handler for modal confirm
    const handleModalConfirm = async () => {
        if (!modal.open) return;
        setActionLoading(true);
        setActionError('');
        setActionSuccess('');
        try {
            if (modal.type === 'ban') {
                await fetch(`${ADMIN_API}/ban-user`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-admin-email': ADMIN_EMAIL },
                    body: JSON.stringify({ uid: modal.row.uid, banned: true })
                });
                setActionSuccess('User banned');
            } else if (modal.type === 'unlock') {
                await fetch(`${ADMIN_API}/manual-unlock`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-admin-email': ADMIN_EMAIL },
                    body: JSON.stringify({ viewerId: modal.row.email || modal.row.viewerId, contentId: modal.row.contentId || '', creatorId: modal.row.creatorId || '' })
                });
                setActionSuccess('Manual unlock successful');
            } else if (modal.type === 'refund') {
                await fetch(`${ADMIN_API}/refund`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-admin-email': ADMIN_EMAIL },
                    body: JSON.stringify({ paymentId: modal.row.paymentId || modal.row.id, amount: modal.row.amount, reason: 'Admin refund' })
                });
                setActionSuccess('Refund requested');
            } else if (modal.type === 'edit') {
                if (modal.row.uid) {
                    // Edit user
                    await fetch(`${ADMIN_API}/user`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', 'x-admin-email': ADMIN_EMAIL },
                        body: JSON.stringify({ uid: modal.row.uid, ...modal.row })
                    });
                    setActionSuccess('User updated');
                } else if (modal.row.id) {
                    // Edit content
                    await fetch(`${ADMIN_API}/content`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json', 'x-admin-email': ADMIN_EMAIL },
                        body: JSON.stringify({ id: modal.row.id, ...modal.row })
                    });
                    setActionSuccess('Content updated');
                }
            }
            await refreshData();
        } catch (e) {
            setActionError(e.message || 'Action failed');
        } finally {
            setActionLoading(false);
        }
    };

    // Add handler for marking withdrawal as paid
    const markWithdrawalPaid = async (row) => {
        try {
            await fetch('/api/admin/withdrawals/mark-paid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-admin-email': ADMIN_EMAIL },
                body: JSON.stringify({ id: row.id })
            });
            await refreshData();
        } catch (e) {
            alert('Failed to mark as paid: ' + (e.message || e));
        }
    };

    // Add handler for exporting withdrawals
    const exportWithdrawals = () => {
        window.open('/api/admin/withdrawals/export?x-admin-email=' + encodeURIComponent(ADMIN_EMAIL), '_blank');
    };

    // Add handler for payment done
    const paymentDone = async (row) => {
        setWithdrawalLoadingId(row.id);
        try {
            await fetch('/api/admin/withdrawals/payment-done', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-admin-email': ADMIN_EMAIL },
                body: JSON.stringify({ id: row.id })
            });
            await refreshData();
        } catch (e) {
            alert('Failed to mark as paid and deduct wallet: ' + (e.message || e));
        } finally {
            setWithdrawalLoadingId(null);
        }
    };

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
                            {stats && (
                                <div className="mt-6 grid grid-cols-2 gap-4 text-left">
                                    <div><b>Total Users:</b> {stats.totalUsers}</div>
                                    <div><b>Total Payments:</b> {stats.totalPayments}</div>
                                    <div><b>Total Revenue:</b> ₹{stats.totalRevenue}</div>
                                    <div><b>Total Unlocks:</b> {stats.totalUnlocks}</div>
                                    <div><b>Total Refunds:</b> {stats.totalRefunds}</div>
                                </div>
                            )}
                            {/* Simple revenue chart placeholder */}
                            {stats && (
                                <div className="mt-8">
                                    <h3 className="font-bold mb-2">Revenue (Total)</h3>
                                    <div className="w-full h-32 bg-orange-100 rounded flex items-end">
                                        <div style={{ height: `${Math.min(stats.totalRevenue / 10, 100)}%`, width: '100%', background: '#fb923c' }}></div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
                {active === 'users' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Users</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['uid', 'email', 'displayName', 'disabled']} data={users} searchKey="email" filters={[{ key: 'disabled', label: 'Disabled', options: ['true', 'false'] }]} actions={[
                            { label: 'Ban', onClick: (row) => handleAction('ban', row) },
                            { label: 'Unlock', onClick: (row) => handleAction('unlock', row) }
                        ]} exportable />
                    </div>
                )}
                {active === 'payments' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Payments</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'viewerId', 'creatorId', 'contentId', 'amount', 'paymentStatus', 'createdAt']} data={payments} searchKey="viewerId" filters={[{ key: 'paymentStatus', label: 'Payment Status', options: ['pending', 'completed', 'failed'] }]} actions={[
                            { label: 'Refund', onClick: (row) => handleAction('refund', row) }
                        ]} exportable />
                    </div>
                )}
                {active === 'content' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Content</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'title', 'creatorId', 'price']} data={contents} searchKey="title" filters={[{ key: 'creatorId', label: 'Creator', options: creators.map(c => c.id) }]} actions={[
                            { label: 'Edit', onClick: (row) => handleAction('edit', row) }
                        ]} exportable />
                    </div>
                )}
                {active === 'creators' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Creators</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'email', 'displayName']} data={creators} searchKey="email" actions={[
                            { label: 'Edit', onClick: (row) => handleAction('edit', row) }
                        ]} exportable />
                    </div>
                )}
                {active === 'logs' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">OrderMeta Logs</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <DataTable columns={['id', 'contentId', 'creatorId', 'viewerEmail', 'createdAt']} data={logs} searchKey="viewerEmail" actions={[
                            { label: 'Edit', onClick: (row) => handleAction('edit', row) }
                        ]} exportable />
                    </div>
                )}
                {active === 'withdrawals' && (
                    <div>
                        <h2 className="text-xl font-bold mb-4">Withdrawals</h2>
                        {error && <div className="text-red-600 mb-2">{error}</div>}
                        <button className="mb-2 px-3 py-1 bg-orange-500 text-white rounded" onClick={exportWithdrawals}>Export CSV</button>
                        <DataTable
                            columns={['creator', 'amount', 'upi', 'status', 'createdAt']}
                            data={withdrawals}
                            searchKey="creator"
                            actions={[{
                                label: 'Payment Done',
                                onClick: paymentDone,
                                loading: withdrawalLoadingId,
                                render: (row) => row.status !== 'paid',
                            }]}
                            exportable={false}
                        />
                    </div>
                )}
                {/* Placeholder Modal for actions */}
                {modal.open && (
                    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
                        <div className="bg-white rounded shadow-lg p-6 min-w-[300px] max-w-[90vw]">
                            <h3 className="text-lg font-bold mb-2 capitalize">{modal.type} Action</h3>
                            <pre className="bg-gray-100 p-2 rounded text-xs mb-4 max-h-40 overflow-auto">{JSON.stringify(modal.row, null, 2)}</pre>
                            {actionError && <div className="text-red-600 mb-2">{actionError}</div>}
                            {actionSuccess && <div className="text-green-600 mb-2">{actionSuccess}</div>}
                            <div className="flex gap-2 justify-end">
                                <button className="px-4 py-2 bg-gray-200 rounded" onClick={() => { setModal({ open: false, type: '', row: null }); setActionError(''); setActionSuccess(''); }}>Cancel</button>
                                <button className="px-4 py-2 bg-orange-500 text-white rounded" onClick={handleModalConfirm} disabled={actionLoading}>{actionLoading ? 'Processing...' : 'Confirm'}</button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
} 