
import { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Wallet, LogOut, Share, TrendingUp } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

const CreatorDashboard = ({ user, onLogout }) => {
  const [walletBalance, setWalletBalance] = useState(user.walletBalance);
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    price: ''
  });
  const [contents, setContents] = useState([]);
  // Load contents from Firestore on mount
  useEffect(() => {
    const fetchContents = async () => {
      try {
        const { db } = await import("../lib/firebase");
        const { collection, getDocs, query, where, orderBy } = await import("firebase/firestore");
        // You can use a global 'contents' collection or per-user subcollection
        const q = query(
          collection(db, "contents"),
          where("creatorId", "==", user.id || user.uid || user.email),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        setContents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        // Ignore errors for now
      }
    };
    fetchContents();
  }, [user]);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);
  const { toast } = useToast();

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadData.title || !uploadData.price) {
      toast({
        title: "Error",
        description: "Please fill in title and price",
        variant: "destructive"
      });
      return;
    }
    if (!file) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive"
      });
      return;
    }
    setUploading(true);
    try {
      // Firebase Storage upload
      const { storage } = await import("../lib/firebase");
      const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const storageRef = ref(storage, `media/${user.id || user.uid || user.email}/${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      // Save metadata to Firestore
      const { db } = await import("../lib/firebase");
      const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
      const docRef = await addDoc(collection(db, "contents"), {
        creatorId: user.id || user.uid || user.email,
        title: uploadData.title,
        description: uploadData.description,
        price: parseInt(uploadData.price),
        mediaUrl: downloadURL,
        fileName: file.name,
        unlocks: 0,
        earnings: 0,
        createdAt: serverTimestamp(),
      });
      setContents(prev => [{
        id: docRef.id,
        creatorId: user.id || user.uid || user.email,
        title: uploadData.title,
        description: uploadData.description,
        price: parseInt(uploadData.price),
        mediaUrl: downloadURL,
        fileName: file.name,
        unlocks: 0,
        earnings: 0,
        createdAt: new Date(),
      }, ...prev]);
      setUploadData({ title: '', description: '', price: '' });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast({
        title: "Success!",
        description: "Content uploaded successfully",
      });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err.message || String(err),
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleWithdraw = () => {
    if (walletBalance <= 0) {
      toast({
        title: "Error",
        description: "No balance to withdraw",
        variant: "destructive"
      });
      return;
    }

    const withdrawAmount = walletBalance;
    setWalletBalance(0);
    
    toast({
      title: "Withdrawal Successful!",
      description: `₹${withdrawAmount} has been sent to your UPI ID: ${user.upiId}`,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-orange-100">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-orange-500">INFAN</h1>
            <span className="text-sm text-gray-500">Creator Dashboard</span>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">Welcome, {user.name}</span>
            <Button 
              onClick={onLogout}
              variant="outline"
              size="sm"
              className="border-orange-200 text-orange-600 hover:bg-orange-50"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-orange-500 to-orange-400 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100">Wallet Balance</p>
                  <p className="text-3xl font-bold">₹{walletBalance}</p>
                </div>
                <Wallet className="w-8 h-8 text-orange-200" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600">Total Content</p>
                  <p className="text-3xl font-bold text-orange-600">{contents.length}</p>
                </div>
                <Upload className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600">Total Earnings</p>
                  <p className="text-3xl font-bold text-orange-600">
                    ₹{contents.reduce((sum, content) => sum + content.earnings, 0)}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="upload" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="upload">Upload Content</TabsTrigger>
            <TabsTrigger value="content">My Content</TabsTrigger>
            <TabsTrigger value="wallet">Wallet</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Upload New Content
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <Label htmlFor="title">Content Title</Label>
                    <Input
                      id="title"
                      value={uploadData.title}
                      onChange={(e) => setUploadData(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter content title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={uploadData.description}
                      onChange={(e) => setUploadData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe your content"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="price">Price (₹)</Label>
                    <Input
                      id="price"
                      type="number"
                      value={uploadData.price}
                      onChange={(e) => setUploadData(prev => ({ ...prev, price: e.target.value }))}
                      placeholder="Set price for your content"
                    />
                  </div>
                  <div className="border-2 border-dashed border-orange-200 rounded-lg p-8 text-center">
                    <Upload className="w-12 h-12 text-orange-400 mx-auto mb-4" />
                    <input
                      type="file"
                      accept="image/*,video/*"
                      ref={fileInputRef}
                      onChange={e => setFile(e.target.files[0])}
                      className="mb-2"
                    />
                    <p className="text-gray-600">Select an image or video to upload (max 50MB)</p>
                    {file && <p className="text-sm text-orange-600 mt-2">Selected: {file.name}</p>}
                  </div>
                  <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600" disabled={uploading}>
                    {uploading ? "Uploading..." : "Upload Content"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="mt-6">
            <div className="space-y-4">
              {contents.map((content) => (
                <Card key={content.id}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{content.title}</h3>
                        <p className="text-gray-600 mt-1">{content.description}</p>
                        <div className="flex gap-4 mt-3 text-sm text-gray-500">
                          <span>Price: ₹{content.price}</span>
                          <span>Unlocks: {content.unlocks}</span>
                          <span>Earnings: ₹{content.earnings}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Share className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="wallet" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Wallet Balance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-orange-600 mb-4">₹{walletBalance}</p>
                    <Button 
                      onClick={handleWithdraw}
                      className="w-full bg-orange-500 hover:bg-orange-600"
                      disabled={walletBalance <= 0}
                    >
                      Withdraw to UPI
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Shareable Profile Link</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-3 bg-gray-50 rounded border">
                      <p className="text-sm text-gray-600">infan.com/u/{typeof user.name === 'string' ? user.name.toLowerCase() : ''}</p>
                    </div>
                    <Button variant="outline" className="w-full">
                      <Share className="w-4 h-4 mr-2" />
                      Share Profile
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>


          <TabsContent value="profile" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <EditableProfile user={user} />
              </CardContent>
            </Card>
          </TabsContent>

// Editable profile form as a component
function EditableProfile({ user }) {
  const [name, setName] = useState(user.name || '');
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { db } = await import("../lib/firebase");
      const { doc, setDoc } = await import("firebase/firestore");
      await setDoc(doc(db, "creators", user.id || user.uid || user.email), {
        name,
        upi: upiId,
        email: user.email,
      }, { merge: true });
      toast({ title: "Profile updated!" });
    } catch (err) {
      toast({ title: "Failed to update profile", description: err.message || String(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div>
        <Label>Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div>
        <Label>Email</Label>
        <Input value={user.email} readOnly />
      </div>
      <div>
        <Label>UPI ID</Label>
        <Input value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="Enter your UPI ID" />
      </div>
      <Button type="submit" className="bg-orange-500 hover:bg-orange-600" disabled={saving}>
        {saving ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}

// Editable profile form component
function ProfileForm({ user }) {
  const [name, setName] = useState(user.name || '');
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { db } = await import("../lib/firebase");
      const { doc, setDoc } = await import("firebase/firestore");
      await setDoc(doc(db, "creators", user.id || user.uid || user.email), {
        name,
        upi: upiId,
        email: user.email,
      }, { merge: true });
      toast({ title: "Profile updated!" });
    } catch (err) {
      toast({ title: "Failed to update profile", description: err.message || String(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div>
        <Label>Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div>
        <Label>Email</Label>
        <Input value={user.email} readOnly />
      </div>
      <div>
        <Label>UPI ID</Label>
        <Input value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="Enter your UPI ID" />
      </div>
      <Button type="submit" className="bg-orange-500 hover:bg-orange-600" disabled={saving}>
        {saving ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}
        </Tabs>
      </div>
    </div>
  );
};



// Editable profile form as a component (must be outside main component)
import React from 'react';
function EditableProfile({ user }) {
  const [name, setName] = useState(user.name || '');
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { db } = await import("../lib/firebase");
      const { doc, setDoc } = await import("firebase/firestore");
      await setDoc(doc(db, "creators", user.id || user.uid || user.email), {
        name,
        upi: upiId,
        email: user.email,
      }, { merge: true });
      toast({ title: "Profile updated!" });
    } catch (err) {
      toast({ title: "Failed to update profile", description: err.message || String(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div>
        <Label>Name</Label>
        <Input value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div>
        <Label>Email</Label>
        <Input value={user.email} readOnly />
      </div>
      <div>
        <Label>UPI ID</Label>
        <Input value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="Enter your UPI ID" />
      </div>
      <Button type="submit" className="bg-orange-500 hover:bg-orange-600" disabled={saving}>
        {saving ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}

export default CreatorDashboard;
