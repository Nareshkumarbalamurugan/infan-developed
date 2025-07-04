import { useState } from 'react';
import { auth, db } from "../lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const LoginModal = ({ isOpen, onClose, onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: ''
  });
  const { toast } = useToast();
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }
    if (!isLogin && !formData.name) {
      toast({
        title: "Error",
        description: "Please enter your name",
        variant: "destructive"
      });
      return;
    }
    try {
      let userCred;
      if (isLogin) {
        userCred = await signInWithEmailAndPassword(auth, formData.email, formData.password);
      } else {
        userCred = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        // Store user details in Firestore
        const user = userCred.user;
        await setDoc(doc(db, "creators", user.uid), {
          uid: user.uid,
          name: formData.name,
          email: formData.email,
          createdAt: new Date(),
          walletBalance: 0
        });
      }
      const user = userCred.user;
      toast({
        title: "Success!",
        description: `Welcome ${user.email}!`,
      });
      onLogin(user);
    } catch (err) {
      toast({
        title: "Authentication Error",
        description: err.message,
        variant: "destructive"
      });
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-[#232336] text-white border-0 shadow-xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold text-[#6366f1]">
            {isLogin ? 'Creator Login' : 'Join as Creator'}
          </DialogTitle>
        </DialogHeader>
        <Card className="bg-[#232336] text-white border border-white/20 rounded-2xl shadow-xl mt-4">
          <CardContent>
            {!showReset ? (
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                {!isLogin && (
                  <div>
                    <Label htmlFor="creator-name">Full Name</Label>
                    <Input
                      id="creator-name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder="Enter your name"
                      className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
                    />
                  </div>
                )}
                <div>
                  <Label htmlFor="creator-email">Email</Label>
                  <Input
                    id="creator-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="Enter your email"
                    className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
                  />
                </div>
                <div>
                  <Label htmlFor="creator-password">Password</Label>
                  <Input
                    id="creator-password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    placeholder="Enter your password"
                    className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
                  />
                </div>
                <div className="text-right mb-2">
                  <button
                    type="button"
                    className="text-sm text-blue-400 hover:underline bg-transparent border-0 p-0"
                    onClick={() => { setShowReset(true); setResetSent(false); setResetEmail(''); setResetError(''); }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <Button type="submit" className="bg-[#6366f1] text-white font-bold rounded-xl w-full mt-2">
                  {isLogin ? 'Login' : 'Create Creator Account'}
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
                    className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
                  />
                </div>
                <Button type="submit" className="bg-[#6366f1] text-white font-bold rounded-xl w-full mt-2">
                  Send Reset Email
                </Button>
                {resetSent && <div className="text-green-400 mt-2 text-center">Reset email sent!</div>}
                {resetError && <div className="text-red-400 mt-2 text-center text-sm">{resetError}</div>}
                <div className="mt-2 text-right">
                  <button type="button" className="text-sm text-blue-400 hover:underline bg-transparent border-0 p-0" onClick={() => setShowReset(false)}>
                    Back to Login
                  </button>
                </div>
              </form>
            )}
            <div className="text-center mt-4">
              <Button
                variant="link"
                className="text-[#6366f1] underline"
                onClick={() => setIsLogin((v) => !v)}
              >
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
};

export default LoginModal;
