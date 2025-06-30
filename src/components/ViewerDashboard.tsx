

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Filter } from 'lucide-react';
import { Tooltip } from '@radix-ui/react-tooltip';
import { LogOut, Lock, Unlock, Heart, Star } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import PaymentModal from "@/components/PaymentModal";



const ViewerDashboard = ({ user, onLogout }) => {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("date-desc");
  const [showLockInfo, setShowLockInfo] = useState(null); // contentId for mini modal
  const [unlockedContent, setUnlockedContent] = useState(new Set());
  // Fetch unlocked content for this user from Firestore
  useEffect(() => {
    if (!user || !user.email) return;
    const fetchUnlocks = async () => {
      try {
        const { db } = await import("../lib/firebase");
        const { collection, getDocs, query, where } = await import("firebase/firestore");
        const q = query(collection(db, "unlocks"), where("viewerId", "==", user.email));
        const snap = await getDocs(q);
        const unlockedIds = new Set(snap.docs.map(doc => doc.data().contentId));
        setUnlockedContent(unlockedIds);
      } catch (err) {
        setUnlockedContent(new Set());
        console.error('Error fetching unlocks:', err);
      }
    };
    fetchUnlocks();
  }, [user && user.email]);
  const [paymentModal, setPaymentModal] = useState({ isOpen: false, content: null });
  const [showUnlockedCard, setShowUnlockedCard] = useState(null); // content to show after payment
  const { toast } = useToast();

  // Fetch all content from Firestore
  const [allContent, setAllContent] = useState([]);
  useEffect(() => {
    const fetchAllContent = async () => {
      try {
        const { db } = await import("../lib/firebase");
        const { collection, getDocs } = await import("firebase/firestore");
        const snap = await getDocs(collection(db, "contents"));
        setAllContent(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        setAllContent([]);
        console.error('Error fetching all content:', err);
      }
    };
    fetchAllContent();
  }, []);

  // Open payment modal for content
  const handleUnlock = (content) => {
    setPaymentModal({ isOpen: true, content: { ...content, creatorName: content.creatorId } });
  };

  // After payment, unlock content and show confirmation
  const handlePaymentSuccess = (contentId) => {
    // Refetch unlocks from Firestore to update UI
    if (user && user.email) {
      (async () => {
        try {
          const { db } = await import("../lib/firebase");
          const { collection, getDocs, query, where } = await import("firebase/firestore");
          const q = query(collection(db, "unlocks"), where("viewerId", "==", user.email));
          const snap = await getDocs(q);
          const unlockedIds = new Set(snap.docs.map(doc => doc.data().contentId));
          setUnlockedContent(unlockedIds);
        } catch (err) {
          setUnlockedContent(new Set());
        }
      })();
    }
    setPaymentModal({ isOpen: false, content: null });
    // Find the unlocked content and show it in a card
    const unlocked = allContent.find(c => c.id === contentId);
    setShowUnlockedCard(unlocked ? { ...unlocked, creatorName: unlocked.creatorId } : null);
    toast({
      title: "Content Unlocked!",
      description: "You can now access this premium content",
    });
  };

  const isContentUnlocked = (contentId) => unlockedContent.has(contentId);



  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white font-sans" style={{ fontFamily: 'Inter, Poppins, Rubik, sans-serif' }}>
      {/* Home-style Hero Section for logged-in viewers */}
      <div className="w-full flex items-center justify-center mb-16 pt-12">
        <div className="relative w-full bg-gradient-to-r from-[#FF6A00] via-[#FF7A1A] to-[#FF6A00] shadow-xl py-20 px-6 mx-auto rounded-2xl flex flex-col items-center">
          <h1 className="text-6xl md:text-8xl font-extrabold text-white mb-6 drop-shadow text-center tracking-tight">INFAN</h1>
          <div className="pt-2 md:pt-8"></div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 mt-2 md:mt-8 text-center tracking-tight">Welcome, {user.name}!</h2>
          <p className="text-xl md:text-2xl font-medium mb-8 text-orange-100 text-center max-w-2xl">Browse and unlock premium content from top creators. Support your favorites and enjoy exclusive media!</p>
          <div className="flex justify-center gap-4">
            <Button className="bg-white text-[#FF6A00] hover:bg-black hover:text-white px-10 py-4 text-xl font-semibold rounded-full shadow-lg border-2 border-white transition-colors duration-200">Browse Creators</Button>
          </div>
        </div>
      </div>

      {/* Top Bar */}
      <div className="container mx-auto px-4 flex flex-col md:flex-row md:items-center md:justify-between mb-10 gap-6">
        <div className="flex items-center gap-6">
          <h2 className="text-3xl font-bold text-[#FF6A00] tracking-tight">All Premium Content</h2>
          <span className="text-gray-500 text-base font-medium">{allContent.length} items</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-base text-gray-700 font-medium">Welcome, {user.name}</span>
          <Button onClick={onLogout} variant="outline" size="sm" className="border-[#FF7A1A] text-[#FF6A00] hover:bg-[#FF7A1A]/10 px-5 py-2 font-semibold rounded-lg">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </div>

      {/* Search Bar with Filter */}
      <div className="container mx-auto px-4 mb-10 flex flex-col md:flex-row md:items-center md:gap-4 gap-3">
        <div className="relative w-full md:w-1/2 flex items-center">
          <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-[#FF6A00] w-6 h-6" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search content, creators, or tags..."
            className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-[#FF7A1A] focus:outline-none focus:ring-2 focus:ring-[#FF6A00] text-lg shadow font-medium"
          />
        </div>
        <div className="flex gap-2 mt-2 md:mt-0">
          <select value={sort} onChange={e => setSort(e.target.value)} className="px-4 py-2 rounded-lg border-2 border-[#FF7A1A] text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6A00]">
            <option value="date-desc">Newest</option>
            <option value="date-asc">Oldest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="unlocks-desc">Most Unlocked</option>
          </select>
        </div>
      </div>

      {/* All Content Grid from Firestore, grouped by creator */}
      <div className="container mx-auto px-4 pb-20">
        {allContent.length === 0 ? (
          <div className="col-span-full text-center text-gray-500 py-8">
            No content found. Creators haven't uploaded any content yet.
          </div>
        ) : (
          // Group content by creatorId
          Object.entries(
            allContent
              .filter(content => {
                // Always use .name for search and grouping if available
                const creatorName = content.name || content.displayName || content.creatorName || content.creatorId || 'Unknown';
                if (search && !(
                  content.title?.toLowerCase().includes(search.toLowerCase()) ||
                  content.description?.toLowerCase().includes(search.toLowerCase()) ||
                  creatorName?.toLowerCase().includes(search.toLowerCase())
                )) return false;
                return true;
              })
              // Sorting (apply after filtering)
              .sort((a, b) => {
                if (sort === 'date-desc') return (b.createdAt || 0) - (a.createdAt || 0);
                if (sort === 'date-asc') return (a.createdAt || 0) - (b.createdAt || 0);
                if (sort === 'price-asc') return (a.price || 0) - (b.price || 0);
                if (sort === 'price-desc') return (b.price || 0) - (a.price || 0);
                if (sort === 'unlocks-desc') return (b.unlocks || 0) - (a.unlocks || 0);
                return 0;
              })
              .reduce((acc, content) => {
                // Always use UID as group key for creators
                const creatorKey = content.creatorId || content.uid || 'Unknown';
                if (!acc[creatorKey]) acc[creatorKey] = { contents: [], creatorName: '' };
                acc[creatorKey].contents.push(content);
                // Set creatorName if not already set and available
                if (!acc[creatorKey].creatorName) {
                  acc[creatorKey].creatorName = content.name || content.displayName || content.creatorName || content.creatorId || 'Unknown Creator';
                }
                return acc;
              }, {})
          ).map(([creatorId, group]) => {
            const groupObj = group as { contents: any[]; creatorName: string };
            const groupContents = groupObj.contents;
            const creatorName = groupObj.creatorName;
            return (
              <div key={creatorId} className="mb-12">
                <div className="flex items-center gap-3 mb-4">
                  <Star className="w-5 h-5 text-[#FF6A00]" />
                  <span className="text-2xl font-bold text-[#FF6A00]">{creatorName}</span>
                  <span className="text-gray-400 text-base font-medium">({groupContents.length} post{groupContents.length > 1 ? 's' : ''})</span>
                  {/* Move follow/star button here if needed in future */}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
                  {groupContents.map(content => {
                    const unlocked = isContentUnlocked(content.id);
                    const isVideo = content.mediaUrl && content.mediaUrl.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
                    return (
                      <Card key={content.id} className="overflow-hidden shadow-xl border border-orange-200 hover:shadow-2xl hover:border-orange-400 transition-all duration-200 bg-white flex flex-col rounded-2xl">
                        <CardHeader className="bg-gradient-to-r from-[#FFFAF3] to-[#FFF3E6] pb-2 rounded-t-2xl">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <CardTitle className="text-xl font-bold text-[#22223B] truncate tracking-tight">{content.title}</CardTitle>
                              <p className="text-base text-[#4B5563] truncate font-medium">{content.description}</p>
                              {/* Date uploaded */}
                              {content.createdAt && (
                                <div className="text-xs text-gray-400 mt-1">
                                  Uploaded: {new Date(
                                    typeof content.createdAt === 'object' && content.createdAt.seconds
                                      ? content.createdAt.seconds * 1000
                                      : typeof content.createdAt === 'number'
                                        ? content.createdAt
                                        : Date.parse(content.createdAt)
                                  ).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                                </div>
                              )}
                              {/* Removed badge with creator info from card */}
                            </div>
                            {/* Price badge top-right */}
                            <div className="ml-2">
                              <span className="inline-block bg-gradient-to-r from-[#FF6A00] via-[#FF7A1A] to-[#FF6A00] text-white text-base font-bold px-4 py-1 rounded-full shadow-lg border-2 border-white">
                                ₹{content.price}
                              </span>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="p-6 flex-1 flex flex-col justify-between">
                          <div className="relative w-full h-52 mb-4">
                            {/* Media preview with lighter blur for locked */}
                            {content.mediaUrl ? (
                              isVideo ? (
                                unlocked ? (
                                  <div className="relative group w-full h-52">
                                    <video
                                      src={content.mediaUrl}
                                      className="w-full h-52 object-cover rounded-xl cursor-pointer"
                                      controls
                                      onClick={e => {
                                        e.stopPropagation();
                                        const btn = e.currentTarget.parentElement?.querySelector('.download-btn');
                                        if (btn) btn.classList.remove('hidden');
                                      }}
                                    />
                                    <a
                                      href={content.mediaUrl}
                                      download
                                      className="download-btn hidden absolute bottom-3 right-3 bg-[#FF6A00] hover:bg-[#FF7A1A] text-white px-4 py-2 rounded-lg shadow-lg text-sm font-bold z-30 transition"
                                      onClick={e => e.stopPropagation()}
                                    >
                                      Download Video
                                    </a>
                                  </div>
                                ) : (
                                  <div className="w-full h-52 flex items-center justify-center bg-orange-50 rounded-xl relative overflow-hidden">
                                    {/* Blurred autoplaying video preview with lighter blur/brightness */}
                                    <video
                                      src={content.mediaUrl}
                                      autoPlay
                                      muted
                                      loop
                                      playsInline
                                      className="w-full h-52 object-cover rounded-xl filter blur-sm brightness-95"
                                      tabIndex={-1}
                                      style={{ pointerEvents: 'none' }}
                                    />
                                    <div className="absolute inset-0 bg-black/5 backdrop-blur-[2px] z-10 rounded-xl" />
                                    <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
                                      <Lock className="w-12 h-12 text-orange-400 mb-2" />
                                      <span className="text-orange-400 font-semibold text-base bg-white/70 px-2 py-1 rounded shadow">Video preview locked</span>
                                    </div>
                                  </div>
                                )
                              ) : (
                                unlocked ? (
                                  <div className="relative group w-full h-52">
                                    <img
                                      src={content.mediaUrl}
                                      alt={content.title}
                                      className="w-full h-52 object-cover rounded-xl cursor-pointer"
                                      onClick={e => {
                                        e.stopPropagation();
                                        const btn = e.currentTarget.parentElement?.querySelector('.download-btn');
                                        if (btn) btn.classList.remove('hidden');
                                      }}
                                    />
                                    <a
                                      href={content.mediaUrl}
                                      download
                                      className="download-btn hidden absolute bottom-3 right-3 bg-[#FF6A00] hover:bg-[#FF7A1A] text-white px-4 py-2 rounded-lg shadow-lg text-sm font-bold z-30 transition"
                                      onClick={e => e.stopPropagation()}
                                    >
                                      Download Image
                                    </a>
                                  </div>
                                ) : (
                                  <img
                                    src={content.mediaUrl}
                                    alt={content.title}
                                    className={`w-full h-52 object-cover rounded-xl ${!unlocked ? 'filter blur-sm brightness-90' : ''}`}
                                  />
                                )
                              )
                            ) : (
                              <div className="w-full h-52 flex items-center justify-center bg-orange-50 rounded-xl text-orange-300 text-6xl">
                                <Lock className="w-16 h-16" />
                              </div>
                            )}
                            {/* Price badge always visible top-right */}
                            <div className="absolute top-2 right-2 z-10">
                              <span className="inline-block bg-gradient-to-r from-[#FF6A00] via-[#FF7A1A] to-[#FF6A00] text-white text-base font-bold px-4 py-1 rounded-full shadow-lg border-2 border-white">
                                ₹{content.price}
                              </span>
                            </div>
                            {/* Locked overlay: always show blur, only show modal on click */}
                            {!unlocked && (
                              <>
                                <div
                                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/30 rounded-xl cursor-pointer"
                                  onClick={() => setShowLockInfo(content.id)}
                                >
                                  <Lock className="w-12 h-12 text-white mb-2" />
                                  <span className="text-white font-semibold text-lg">Unlock to view</span>
                                </div>
                                {showLockInfo === content.id && (
                                  <div className="absolute z-20 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-orange-200 shadow-xl rounded-xl p-4 w-64 text-center animate-fade-in">
                                    <div className="flex flex-col items-center">
                                      <Lock className="w-8 h-8 text-orange-500 mb-2" />
                                      <div className="font-bold text-[#FF6A00] mb-1">Premium Content Locked</div>
                                      <div className="text-gray-700 text-sm mb-2">Unlock to view the full {isVideo ? 'video' : 'image'} and support the creator!</div>
                                      <div className="text-gray-500 text-xs mb-2">You’ll get instant access after payment.</div>
                                      <Button size="sm" className="bg-[#FF6A00] hover:bg-[#FF7A1A] text-white rounded-full px-4 py-1 mt-2" onClick={() => handleUnlock(content)}>
                                        Unlock for ₹{content.price}
                                      </Button>
                                      <button className="text-xs text-gray-400 mt-2 underline" onClick={e => { e.stopPropagation(); setShowLockInfo(null); }}>Close</button>
                                    </div>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-sm text-[#4B5563] font-medium">Unlocks: {content.unlocks}</span>
                          </div>
                          {unlocked ? (
                            <Button size="lg" className="bg-green-500 hover:bg-green-600 w-full mt-2 text-lg font-bold py-3 rounded-xl" disabled>
                              Unlocked
                            </Button>
                          ) : (
                            <Button size="lg" className="bg-[#FF6A00] hover:bg-[#FF7A1A] w-full mt-2 text-lg font-bold py-3 rounded-xl text-white transition-colors duration-200 shadow-md hover:scale-105" onClick={() => handleUnlock(content)}>
                              Unlock
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      <PaymentModal 
        isOpen={paymentModal.isOpen}
        onClose={() => setPaymentModal({ isOpen: false, content: null })}
        content={paymentModal.content}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* Show unlocked card content after payment */}
      {showUnlockedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 relative">
            <button
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-xl"
              onClick={() => setShowUnlockedCard(null)}
              aria-label="Close"
            >
              ×
            </button>
            <h3 className="text-xl font-bold text-orange-600 mb-2">{showUnlockedCard.title}</h3>
            <p className="text-gray-700 mb-2">by {showUnlockedCard.creatorName}</p>
            <div className="mb-4 text-2xl font-bold text-green-600">Unlocked!</div>
            <div className="text-sm text-gray-600 mb-4">Thank you for your payment. Enjoy your premium content.</div>
            {/* You can add more content details or media here */}
            <button
              className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded"
              onClick={() => setShowUnlockedCard(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full bg-white border-t border-orange-100 py-6 mt-12">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-orange-500 font-bold text-lg">
            INFAN
            <span className="text-gray-400 font-normal text-sm ml-2">&copy; {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            <a href="/privacy-policy" className="hover:text-orange-500 transition">Privacy Policy</a>
            <a href="/terms-and-conditions" className="hover:text-orange-500 transition">Terms & Conditions</a>
            <a href="/shipping-policy" className="hover:text-orange-500 transition">Shipping Policy</a>
            <a href="/cancellations-and-refunds" className="hover:text-orange-500 transition">Cancellations & Refunds</a>
            <a href="/contact-us" className="hover:text-orange-500 transition">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ViewerDashboard;
