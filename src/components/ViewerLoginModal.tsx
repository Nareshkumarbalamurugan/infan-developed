import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { auth, db } from '../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

const ViewerLoginModal = ({ isOpen, onClose, onLogin }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ email: '', password: '', name: '' });
    const { toast } = useToast();
    const [showReset, setShowReset] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const [resetSent, setResetSent] = useState(false);
    const [resetError, setResetError] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.email || !formData.password || (!isLogin && !formData.name)) {
            toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
            return;
        }
        try {
            let userCred;
            if (isLogin) {
                userCred = await signInWithEmailAndPassword(auth, formData.email, formData.password);
            } else {
                userCred = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
                const user = userCred.user;
                await setDoc(doc(db, 'viewers', user.uid), {
                    uid: user.uid,
                    name: formData.name,
                    email: formData.email,
                    createdAt: new Date()
                });
            }
            const user = userCred.user;
            toast({ title: 'Success!', description: `Welcome ${user.email}!` });
            onLogin(user);
        } catch (err) {
            toast({ title: 'Authentication Error', description: err.message, variant: 'destructive' });
        }
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm relative border border-emerald-100">
                <button className="absolute top-3 right-3 text-gray-400 hover:text-emerald-500 text-2xl font-bold" onClick={onClose}>&times;</button>
                <h2 className="text-2xl font-extrabold mb-4 text-emerald-600 text-center">Viewer Login</h2>
                {!showReset ? (
                    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                        {!isLogin && (
                            <div>
                                <Label htmlFor="viewer-name">Full Name</Label>
                                <Input
                                    id="viewer-name"
                                    type="text"
                                    value={formData.name}
                                    onChange={e => handleInputChange('name', e.target.value)}
                                    placeholder="Enter your name"
                                    className="bg-gray-50 border border-emerald-100 text-emerald-900 font-semibold placeholder-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 rounded-xl transition"
                                />
                            </div>
                        )}
                        <div>
                            <Label htmlFor="viewer-email">Email</Label>
                            <Input
                                id="viewer-email"
                                type="email"
                                value={formData.email}
                                onChange={e => handleInputChange('email', e.target.value)}
                                placeholder="Enter your email"
                                className="bg-gray-50 border border-emerald-100 text-emerald-900 font-semibold placeholder-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 rounded-xl transition"
                            />
                        </div>
                        <div>
                            <Label htmlFor="viewer-password">Password</Label>
                            <Input
                                id="viewer-password"
                                type="password"
                                value={formData.password}
                                onChange={e => handleInputChange('password', e.target.value)}
                                placeholder="Enter your password"
                                className="bg-gray-50 border border-emerald-100 text-emerald-900 font-semibold placeholder-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 rounded-xl transition"
                            />
                        </div>
                        <div className="text-right mb-2">
                            <button
                                type="button"
                                className="text-sm text-emerald-600 hover:underline bg-transparent border-0 p-0"
                                onClick={() => { setShowReset(true); setResetSent(false); setResetEmail(''); setResetError(''); }}
                            >
                                Forgot Password?
                            </button>
                        </div>
                        <Button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl w-full mt-2 shadow">
                            {isLogin ? 'Login' : 'Create Viewer Account'}
                        </Button>
                    </form>
                ) : (
                    <form
                        onSubmit={async e => {
                            e.preventDefault();
                            setResetError('');
                            setResetSent(false);
                            try {
                                await sendPasswordResetEmail(auth, resetEmail);
                                setResetSent(true);
                            } catch (err) {
                                setResetError(err.message);
                            }
                        }}
                        className="space-y-4 mt-4"
                    >
                        <div>
                            <Label htmlFor="reset-email">Email</Label>
                            <Input
                                id="reset-email"
                                type="email"
                                value={resetEmail}
                                onChange={e => setResetEmail(e.target.value)}
                                placeholder="Enter your email"
                                className="bg-gray-50 border border-emerald-100 text-emerald-900 font-semibold placeholder-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 rounded-xl transition"
                            />
                        </div>
                        <Button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl w-full mt-2 shadow">
                            Send Reset Email
                        </Button>
                        {resetSent && <div className="text-green-400 mt-2 text-center">Reset email sent!</div>}
                        {resetError && <div className="text-red-400 mt-2 text-center text-sm">{resetError}</div>}
                        <div className="mt-2 text-right">
                            <button type="button" className="text-sm text-emerald-600 hover:underline bg-transparent border-0 p-0" onClick={() => setShowReset(false)}>
                                Back to Login
                            </button>
                        </div>
                    </form>
                )}
                <div className="text-center mt-4">
                    <Button
                        variant="link"
                        className="text-emerald-600 underline"
                        onClick={() => setIsLogin((v) => !v)}
                    >
                        {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default ViewerLoginModal; 