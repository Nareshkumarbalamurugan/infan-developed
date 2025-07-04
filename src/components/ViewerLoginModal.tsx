import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { auth, db } from '../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

const ViewerLoginModal = ({ isOpen, onClose, onLogin }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ email: '', password: '', name: '' });
    const { toast } = useToast();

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
            <div className="bg-[#232336] rounded-2xl shadow-2xl p-8 w-full max-w-sm relative">
                <button className="absolute top-3 right-3 text-white/60 hover:text-white" onClick={onClose}>&times;</button>
                <h2 className="text-2xl font-bold mb-4 text-[#6366f1]">Viewer Login</h2>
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
                                className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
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
                            className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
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
                            className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
                        />
                    </div>
                    <Button type="submit" className="bg-[#6366f1] text-white font-bold rounded-xl w-full mt-2">
                        {isLogin ? 'Login' : 'Create Viewer Account'}
                    </Button>
                </form>
                <div className="text-center mt-4">
                    <Button
                        variant="link"
                        className="text-[#6366f1] underline"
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