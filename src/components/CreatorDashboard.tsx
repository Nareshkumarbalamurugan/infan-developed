import { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Wallet, LogOut, Share, TrendingUp, User, Layers, CreditCard, Menu } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

const SIDEBAR_TABS = [
  { value: 'upload', label: 'Upload', icon: Upload },
  { value: 'content', label: 'Content', icon: Layers },
  { value: 'wallet', label: 'Wallet', icon: CreditCard },
  { value: 'profile', label: 'Profile', icon: User },
];

const CreatorDashboard = ({ user, onLogout }) => {
  const { toast } = useToast();
  const [walletBalance, setWalletBalance] = useState(0);
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    price: '',
    file: null
  });
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  const [contents, setContents] = useState([]);
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [withdrawUPI, setWithdrawUPI] = useState('');
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawSuccess, setWithdrawSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('upload');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Drag and drop handler
  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setUploadData(prev => ({ ...prev, file }));
    }
  };

  // File input handler
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setUploadData(prev => ({ ...prev, file: e.target.files[0] }));
    }
  };

  // Upload handler (uses existing logic, but now with UI feedback)
  const handleUpload = async (e) => {
    e.preventDefault();
    setUploadSuccess(false);
    setUploadError('');
    setUploading(true);
    try {
      // Validate fields
      if (!uploadData.title || !uploadData.description || !uploadData.price || !uploadData.file) {
        setUploadError('Please fill all fields and select a file.');
        setUploading(false);
        return;
      }
      // File size/type check (max 50MB, image/video)
      if (uploadData.file.size > 50 * 1024 * 1024) {
        setUploadError('File size exceeds 50MB limit.');
        setUploading(false);
        return;
      }
      const allowedTypes = ['image/', 'video/'];
      if (!allowedTypes.some(type => uploadData.file.type.startsWith(type))) {
        setUploadError('Only image and video files are allowed.');
        setUploading(false);
        return;
      }
      // Upload to Firebase Storage (existing logic)
      const { storage, db } = await import("../lib/firebase");
      const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const { collection, addDoc, serverTimestamp } = await import("firebase/firestore");
      const fileRef = ref(storage, `media/${user.email}/${Date.now()}_${uploadData.file.name}`);
      await uploadBytes(fileRef, uploadData.file);
      const mediaUrl = await getDownloadURL(fileRef);
      await addDoc(collection(db, "contents"), {
        title: uploadData.title,
        description: uploadData.description,
        price: Number(uploadData.price),
        mediaUrl,
        creatorId: user.email,
        createdAt: serverTimestamp(),
        unlocks: 0,
        earnings: 0
      });
      setUploadSuccess(true);
      setUploadData({ title: '', description: '', price: '', file: null });
      // Optionally refresh content list
      fetchContents();
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };
  // Load contents from Firestore on mount
  // Fetch contents from Firestore
  const fetchContents = async () => {
    try {
      if (!user || !user.email) {
        setContents([]);
        return;
      }
      const { db } = await import("../lib/firebase");
      const { collection, getDocs, query, where, orderBy } = await import("firebase/firestore");
      const q = query(
        collection(db, "contents"),
        where("creatorId", "==", user.email),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      // Debug: log all docs
      console.log('Firestore docs:', snap.docs.map(doc => doc.data()));
      setContents(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      setContents([]);
      console.error('Error fetching contents:', err);
    }
  };

  useEffect(() => {
    fetchContents();
    console.log('Fetching contents for', user?.email);
  }, [user && user.email]);

  // Fetch wallet balance from Firestore
  const fetchWalletBalance = async () => {
    try {
      const { db } = await import("../lib/firebase");
      const { doc, getDoc } = await import("firebase/firestore");
      const walletDoc = await getDoc(doc(db, 'wallets', user.email));
      setWalletBalance(walletDoc.exists() ? walletDoc.data().balance : 0);
    } catch (err) {
      setWalletBalance(0);
    }
  };
  useEffect(() => {
    fetchWalletBalance();
  }, [user && user.email]);

  const handleWithdraw = () => {
    if (walletBalance <= 0) {
      toast({
        title: "Error",
        description: "No balance to withdraw",
        variant: "destructive"
      });
      return;
    }
    setWithdrawModal(true);
    setWithdrawUPI('');
    setWithdrawError('');
    setWithdrawSuccess('');
  };

  const submitWithdraw = async () => {
    setWithdrawLoading(true);
    setWithdrawError('');
    setWithdrawSuccess('');
    if (!withdrawUPI.match(/^[\w.-]+@[\w.-]+$/)) {
      setWithdrawError('Please enter a valid UPI ID.');
      setWithdrawLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creator: user.email, amount: walletBalance, upi: withdrawUPI })
      });
      if (!res.ok) throw new Error(await res.text());
      setWithdrawSuccess('Withdrawal request submitted!');
      setWithdrawModal(false);
      toast({ title: 'Withdrawal requested', description: `₹${walletBalance} to ${withdrawUPI}` });
      await fetchWalletBalance();
    } catch (e) {
      setWithdrawError(e.message || 'Failed to submit withdrawal request.');
    } finally {
      setWithdrawLoading(false);
    }
  };

  // Helper for profile URL
  const profileUrl = user && user.uid ? `${window.location.origin}/u/${user.uid}` : null;
  const handleCopyProfileUrl = () => {
    navigator.clipboard.writeText(profileUrl);
    toast({ title: 'Profile URL copied!' });
  };

  // When saving/updating profile, always store name in lowercase
  async function saveProfile(updates) {
    const { db } = await import("../lib/firebase");
    const { doc, updateDoc } = await import("firebase/firestore");
    const updatesWithLower = { ...updates };
    if (updatesWithLower.name) updatesWithLower.name = updatesWithLower.name.toLowerCase();
    await updateDoc(doc(db, 'creators', user.uid), updatesWithLower);
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#18181b]">
      {/* Mobile Topbar */}
      <div className="flex md:hidden items-center justify-between px-4 py-3 bg-[#232336] shadow z-20">
        <span className="text-2xl font-extrabold text-[#6366f1] tracking-tight">INFAN</span>
        <button onClick={() => setMobileSidebarOpen(v => !v)} className="text-white focus:outline-none">
          <Menu className="w-7 h-7" />
        </button>
      </div>
      {/* Sidebar */}
      <aside className={`fixed md:static top-0 left-0 h-full w-64 px-4 py-8 bg-white/10 backdrop-blur-xl border-r border-white/10 shadow-xl z-30 transition-transform duration-200 md:flex flex-col ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="flex items-center gap-2 mb-10 mt-2 md:block hidden">
          <span className="text-3xl font-extrabold text-[#6366f1] tracking-tight">INFAN</span>
        </div>
        <nav className="flex flex-col gap-2 mt-4">
          {SIDEBAR_TABS.map(tab => (
            <button
              key={tab.value}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-lg font-medium transition-all focus:outline-none ${activeTab === tab.value ? 'bg-[#232336] text-[#6366f1] shadow-lg' : 'text-white/80'}`}
              onClick={() => { setActiveTab(tab.value); setMobileSidebarOpen(false); }}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto mb-2">
          <Button
            onClick={onLogout}
            variant="ghost"
            className="w-full flex items-center gap-2 text-[#6366f1] text-lg ml-2"
          >
            <LogOut className="w-5 h-5" /> Logout
          </Button>
        </div>
      </aside>
      {/* Overlay for mobile sidebar */}
      {mobileSidebarOpen && <div className="fixed inset-0 bg-black/40 z-20 md:hidden" onClick={() => setMobileSidebarOpen(false)} />}
      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center px-2 md:px-8 py-8 w-full">
        <div className="w-full max-w-5xl">
          {/* Profile URL at top */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 px-2">
            <div className="flex items-center gap-2">
              <span className="text-white font-bold text-base md:text-lg">Your Profile URL:</span>
              {profileUrl ? (
                <span className="text-[#6366f1] font-bold text-base md:text-lg break-all">{profileUrl}</span>
              ) : (
                <span className="text-red-500 font-bold text-base md:text-lg">Please set your profile name in Settings to generate your shareable link.</span>
              )}
            </div>
            {profileUrl && (
              <Button className="bg-[#6366f1] text-white font-bold rounded-xl shadow transition disabled:opacity-60 px-4 py-2 text-sm" onClick={handleCopyProfileUrl}>
                <Share className="w-4 h-4 mr-1" /> Copy
              </Button>
            )}
            <div className="text-white/60 text-sm mt-1">Share this link with your fans to let them unlock your content!</div>
          </div>
          {/* Glassy header cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-10">
            <Card className="bg-[#232336] shadow-xl border-0">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-white/70 font-medium">Wallet Balance ₹</p>
                  <p className="text-4xl font-extrabold text-[#6366f1] mt-1">{walletBalance}</p>
                </div>
                <Wallet className="w-10 h-10 text-[#6366f1]" />
              </CardContent>
            </Card>
            <Card className="bg-[#232336] shadow-xl border-0">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-white/70 font-medium">Total Content</p>
                  <p className="text-4xl font-extrabold text-[#6366f1] mt-1">{contents.length}</p>
                </div>
                <Layers className="w-10 h-10 text-[#6366f1]" />
              </CardContent>
            </Card>
            <Card className="bg-[#232336] shadow-xl border-0">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-white/70 font-medium">Total Earnings</p>
                  <p className="text-4xl font-extrabold text-[#6366f1] mt-1">
                    ₹{contents.reduce((sum, content) => sum + (typeof content.earnings === 'number' ? content.earnings : 0), 0)}
                  </p>
                </div>
                <TrendingUp className="w-10 h-10 text-[#6366f1]" />
              </CardContent>
            </Card>
          </div>
          {/* Tab content area with glassmorphism */}
          <div className="w-full bg-[#232336] shadow-xl rounded-3xl p-4 sm:p-6 md:p-10 min-h-[500px] border border-[#232336]">
            {/* Upload Tab */}
            {activeTab === 'upload' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-[#6366f1]"><Upload className="w-6 h-6" /> Upload New Content</h2>
                <form onSubmit={handleUpload} className="space-y-6">
                  <div className="grid gap-6">
                    <div className="border-b pb-6">
                      <Label className="text-base font-bold mb-1 text-white/80" htmlFor="title">Content Title</Label>
                      <Input
                        id="title"
                        className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
                        value={uploadData.title}
                        onChange={e => setUploadData(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="Enter content title"
                      />
                    </div>
                    <div className="border-b pb-6">
                      <Label className="text-base font-bold mb-1 text-white/80" htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition min-h-[80px]"
                        value={uploadData.description}
                        onChange={e => setUploadData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe your content"
                        rows={3}
                      />
                    </div>
                    <div className="border-b pb-6">
                      <Label className="text-base font-bold mb-1 text-white/80" htmlFor="price">Price ₹</Label>
                      <div className="relative">
                        <span className="text-[#6366f1] font-bold absolute left-4 top-1/2 -translate-y-1/2"></span>
                        <Input
                          id="price"
                          type="number"
                          min="1"
                          className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition"
                          value={uploadData.price}
                          onChange={e => setUploadData(prev => ({ ...prev, price: e.target.value }))}
                          placeholder="Set a price"
                        />
                      </div>
                    </div>
                    <div className="border-b pb-6">
                      <Label className="text-base font-bold mb-1 text-white/80">Media File</Label>
                      <div
                        className="input-orange flex flex-col items-center justify-center border-dashed border-2 border-[#FF7A1A] py-8 cursor-pointer hover:bg-orange-50 transition"
                        onDrop={e => {
                          e.preventDefault();
                          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                            setUploadData(prev => ({ ...prev, file: e.dataTransfer.files[0] }));
                          }
                        }}
                        onDragOver={e => e.preventDefault()}
                        onClick={() => fileInputRef.current && fileInputRef.current.click()}
                      >
                        <input
                          type="file"
                          accept="image/*,video/*"
                          ref={fileInputRef}
                          onChange={e => {
                            if (e.target.files && e.target.files[0]) {
                              setUploadData(prev => ({ ...prev, file: e.target.files[0] }));
                            }
                          }}
                          className="hidden"
                        />
                        <span className="text-3xl mb-2">📦</span>
                        <span className="text-lg font-medium text-gray-500">Drag & drop or click to select a file</span>
                        {uploadData.file && (
                          <>
                            <span className="mt-2 text-sm text-[#FF6A00]">{uploadData.file.name} ({(uploadData.file.size / 1024 / 1024).toFixed(2)} MB)</span>
                            <div className="mt-3">
                              {uploadData.file.type.startsWith('image/') ? (
                                <img
                                  src={URL.createObjectURL(uploadData.file)}
                                  alt="preview"
                                  className="w-32 h-32 object-cover rounded border border-orange-200 mx-auto"
                                />
                              ) : uploadData.file.type.startsWith('video/') ? (
                                <video
                                  src={URL.createObjectURL(uploadData.file)}
                                  controls
                                  className="w-32 h-32 object-cover rounded border border-orange-200 mx-auto"
                                />
                              ) : null}
                            </div>
                          </>
                        )}
                        <span className="text-xs text-gray-400 mt-1">Accepted: Images, Videos. Max 50MB.</span>
                      </div>
                    </div>
                  </div>
                  <Button type="submit" className="bg-[#6366f1] text-white font-bold rounded-xl shadow transition disabled:opacity-60 w-full flex items-center justify-center gap-2 text-lg" disabled={uploading}>
                    {uploading ? "Uploading..." : "Upload Content"}
                  </Button>
                  {uploadSuccess && <div className="text-green-600 text-center font-medium mt-2">Upload successful!</div>}
                  {uploadError && <div className="text-red-500 text-center font-medium mt-2">{uploadError}</div>}
                </form>
              </div>
            )}
            {/* Content Tab */}
            {activeTab === 'content' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-[#6366f1]"><Layers className="w-6 h-6" /> My Content</h2>
                <div className="space-y-4">
                  {contents.length === 0 ? (
                    <div className="text-center text-gray-500 py-8">
                      No content found for <b>{user.email}</b>.<br />
                      Check Firestore for a matching document in <code>contents</code>.<br />
                      <span className="text-xs">(If you just uploaded, try refreshing or check browser console for errors.)</span>
                    </div>
                  ) : (
                    contents.map((content) => (
                      <Card key={content.id} className="bg-[#232336] text-white shadow-xl border-0">
                        <CardContent className="p-6">
                          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg">{content.title}</h3>
                              <p className="text-white mt-1">{content.description}</p>
                              <div className="flex gap-4 mt-3 text-sm text-white">
                                <span>Price: ₹{content.price}</span>
                                <span>Unlocks: {content.unlocks}</span>
                                <span>Earnings: ₹{content.earnings}</span>
                              </div>
                            </div>
                            {content.mediaUrl && (
                              content.mediaUrl.match(/\.(mp4|webm|ogg)(\?.*)?$/i) ? (
                                <video
                                  src={content.mediaUrl}
                                  controls
                                  className="w-32 h-32 object-cover rounded border border-orange-200"
                                />
                              ) : (
                                <img
                                  src={content.mediaUrl}
                                  alt={content.title}
                                  className="w-32 h-32 object-cover rounded border border-orange-200"
                                />
                              )
                            )}
                            <div className="flex gap-2">
                              <Button size="sm" className="bg-[#6366f1] text-white font-bold rounded-xl shadow transition disabled:opacity-60">
                                <Share className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}
            {/* Wallet Tab */}
            {activeTab === 'wallet' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-[#6366f1]"><CreditCard className="w-6 h-6" /> Wallet</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="bg-[#232336] text-white shadow-xl border-0">
                    <CardHeader>
                      <CardTitle>Wallet Balance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center">
                        <p className="text-4xl font-bold text-orange-600 mb-4">₹{walletBalance}</p>
                        <Button
                          onClick={handleWithdraw}
                          className="bg-[#6366f1] text-white font-bold rounded-xl shadow transition disabled:opacity-60 w-full"
                          disabled={walletBalance < 500}
                        >
                          Withdraw to UPI
                        </Button>
                        <div className="text-xs text-white/70 mt-2">
                          Minimum withdrawal amount is ₹500
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-[#232336] text-white shadow-xl border-0">
                    <CardHeader>
                      <CardTitle>Shareable Profile Link</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="p-3 bg-gray-50 rounded border">
                          <p className="text-sm text-gray-600">infan.com/u/{typeof user.name === 'string' ? user.name.toLowerCase() : ''}</p>
                        </div>
                        <Button className="bg-[#6366f1] text-white font-bold rounded-xl shadow transition disabled:opacity-60 w-full">
                          <Share className="w-4 h-4 mr-2" />
                          Share Profile
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                {/* Withdraw Modal */}
                {withdrawModal && (
                  <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
                    <div className="bg-[#232336] rounded shadow-lg p-6 min-w-[300px] max-w-[90vw]">
                      <h3 className="text-lg font-bold mb-2">Withdraw to UPI</h3>
                      <div className="text-xs text-white/70 mb-2">Minimum withdrawal amount is ₹500</div>
                      <Input
                        placeholder="Enter your UPI ID"
                        value={withdrawUPI}
                        onChange={e => setWithdrawUPI(e.target.value)}
                        className="mb-2 bg-[#18181b] border border-[#6366f1] text-white placeholder-white/60 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl"
                      />
                      {withdrawError && <div className="text-red-600 mb-2">{withdrawError}</div>}
                      {withdrawSuccess && <div className="text-green-600 mb-2">{withdrawSuccess}</div>}
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" onClick={() => setWithdrawModal(false)} className="border border-white text-black hover:bg-white hover:text-[#232336]">Cancel</Button>
                        <Button onClick={submitWithdraw} disabled={withdrawLoading} className="bg-[#6366f1] text-white font-bold rounded-xl shadow transition disabled:opacity-60">
                          {withdrawLoading ? 'Processing...' : 'Submit'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div>
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-[#6366f1]"><User className="w-6 h-6" /> Profile Settings</h2>
                <Card className="bg-[#232336] text-white shadow-xl border-0">
                  <CardHeader>
                    <CardTitle>Profile Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <EditableProfile user={user} hideUpi />
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

function EditableProfile({ user, hideUpi }) {
  const [profile, setProfile] = useState({ name: user.name || '', email: user.email, avatarUrl: user.avatarUrl || '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const { toast } = useToast();
  const [selectedAvatarFile, setSelectedAvatarFile] = useState(null);

  // Fetch latest profile from Firestore on mount
  useEffect(() => {
    async function fetchProfile() {
      setLoading(true);
      try {
        const { db } = await import("../lib/firebase");
        const { doc, getDoc } = await import("firebase/firestore");
        const snap = await getDoc(doc(db, "creators", user.uid));
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            name: data.name || '',
            email: data.email || user.email,
            avatarUrl: data.avatarUrl || '',
          });
        }
      } catch (err) {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [user.uid]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setSelectedAvatarFile(file);
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Only image files allowed', variant: 'destructive' });
      return;
    }
    setAvatarUploading(true);
    try {
      const { storage, db } = await import("../lib/firebase");
      const { ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const { doc, setDoc } = await import("firebase/firestore");
      const fileRef = ref(storage, `avatars/${user.uid}_${Date.now()}_${file.name}`);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);
      setProfile(p => ({ ...p, avatarUrl: url }));
      await setDoc(doc(db, "creators", user.uid), { avatarUrl: url }, { merge: true });
      toast({ title: 'Profile picture updated!' });
    } catch (err) {
      toast({ title: 'Failed to upload avatar', description: err.message || String(err), variant: 'destructive' });
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { db } = await import("../lib/firebase");
      const { doc, setDoc } = await import("firebase/firestore");
      await setDoc(doc(db, "creators", user.uid), {
        name: profile.name,
        email: user.email,
        avatarUrl: profile.avatarUrl || '',
      }, { merge: true });
      toast({ title: "Profile updated!" });
    } catch (err) {
      toast({ title: "Failed to update profile", description: err.message || String(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div>Loading profile...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-8 card max-w-lg mx-auto mt-8">
      <div className="grid gap-6">
        <div className="border-b pb-6 flex flex-col items-center">
          <Label className="text-base font-bold mb-1 text-white/80">Profile Picture</Label>
          <div className="mb-2">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="avatar" className="w-24 h-24 rounded-full object-cover border-4 border-[#6366f1] shadow" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gray-300 flex items-center justify-center text-3xl font-bold text-white shadow">{profile.name?.[0] || '?'}</div>
            )}
          </div>
          <label htmlFor="avatar-upload" className="inline-block bg-gradient-to-r from-indigo-700 to-purple-800 hover:from-indigo-900 hover:to-purple-900 text-white font-bold rounded-xl px-5 py-2 mt-2 cursor-pointer shadow transition-all duration-200">
            {avatarUploading ? 'Uploading...' : 'Choose File'}
            <input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          </label>
          {selectedAvatarFile && !avatarUploading && (
            <div className="text-xs text-white/70 mt-1">{selectedAvatarFile.name}</div>
          )}
          {avatarUploading && <div className="text-xs text-white/70 mt-1">Uploading...</div>}
        </div>
        <div className="border-b pb-6">
          <Label className="text-base font-bold mb-1 text-white/80">Name</Label>
          <Input className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} placeholder="Enter your name" />
        </div>
        <div className="border-b pb-6">
          <Label className="text-base font-bold mb-1 text-white/80">Email</Label>
          <Input className="bg-[#2d2d3a] border border-[#232336] text-white font-semibold placeholder-white/30 focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1] rounded-xl transition" value={profile.email} readOnly placeholder="Your email" />
        </div>
      </div>
      <Button type="submit" className="bg-[#6366f1] text-white font-bold rounded-xl shadow transition disabled:opacity-60 w-full flex items-center justify-center gap-2 text-lg" disabled={saving}>
        {saving ? "Saving..." : "Save Profile"}
      </Button>
    </form>
  );
}

export default CreatorDashboard;
