
import { useState } from 'react';
import { auth, db } from "../lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const LoginModal = ({ isOpen, onClose, onLogin }) => {
  const [activeTab, setActiveTab] = useState('viewer');
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    upiId: ''
  });
  const { toast } = useToast();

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
    if (!isLogin && activeTab === 'creator' && !formData.upiId) {
      toast({
        title: "Error",
        description: "Please enter your UPI ID",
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
        if (activeTab === 'creator') {
          await setDoc(doc(db, "creators", user.uid), {
            uid: user.uid,
            name: formData.name,
            email: formData.email,
            upiId: formData.upiId,
            createdAt: new Date(),
            walletBalance: 0
          });
        } else {
          await setDoc(doc(db, "viewers", user.uid), {
            uid: user.uid,
            name: formData.name,
            email: formData.email,
            createdAt: new Date()
          });
        }
      }
      const user = userCred.user;
      toast({
        title: "Success!",
        description: `Welcome ${user.email}!`,
      });
      onLogin(user, activeTab);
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold text-orange-600">
            Welcome to INFAN
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="viewer">Viewer</TabsTrigger>
            <TabsTrigger value="creator">Creator</TabsTrigger>
          </TabsList>

          <TabsContent value="viewer">
            <Card>
              <CardHeader>
                <CardTitle className="text-center">
                  {isLogin ? 'Login as Viewer' : 'Join as Viewer'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {!isLogin && (
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        placeholder="Enter your name"
                      />
                    </div>
                  )}
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="Enter your email"
                    />
                  </div>
                  <div>
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      placeholder="Enter your password"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600">
                    {isLogin ? 'Login' : 'Create Account'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="creator">
            <Card>
              <CardHeader>
                <CardTitle className="text-center">
                  {isLogin ? 'Login as Creator' : 'Join as Creator'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {!isLogin && (
                    <div>
                      <Label htmlFor="creator-name">Full Name</Label>
                      <Input
                        id="creator-name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        placeholder="Enter your name"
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
                    />
                  </div>
                  {!isLogin && (
                    <div>
                      <Label htmlFor="upi-id">UPI ID</Label>
                      <Input
                        id="upi-id"
                        type="text"
                        value={formData.upiId}
                        onChange={(e) => handleInputChange('upiId', e.target.value)}
                        placeholder="e.g., priya@okaxis"
                      />
                    </div>
                  )}
                  <Button type="submit" className="btn-orange w-full mt-2">
                    {isLogin ? 'Login' : 'Create Creator Account'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="text-center mt-4">
          <Button
            variant="link"
            onClick={() => setIsLogin(!isLogin)}
            className="text-[#FF6A00] hover:underline font-medium"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Login"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LoginModal;
