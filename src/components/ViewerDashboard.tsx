

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogOut, Lock, Unlock, Heart, Star } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import PaymentModal from "@/components/PaymentModal";



const ViewerDashboard = ({ user, onLogout }) => {
  const [unlockedContent, setUnlockedContent] = useState(new Set([1])); // Pre-unlock one item
  const [paymentModal, setPaymentModal] = useState({ isOpen: false, content: null });
  const [showUnlockedCard, setShowUnlockedCard] = useState(null); // content to show after payment
  const { toast } = useToast();

  // Fetch all content from Firestore
  const [allContent, setAllContent] = useState([]);
  useEffect(() => {
    const fetchAllContent = async () => {
      try {
        const { db } = await import("../lib/firebase");
        const { collection, getDocs, orderBy, query } = await import("firebase/firestore");
        const q = query(collection(db, "contents"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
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
    setUnlockedContent(prev => new Set([...prev, contentId]));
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
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
      {/* Home-style Hero Section for logged-in viewers */}
      <div className="w-full flex items-center justify-center mb-12 pt-10">
        <div className="relative w-full bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 shadow-lg py-16 px-4 mx-auto rounded-none">
          <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-4 drop-shadow text-center">INFAN</h1>
          <div className="pt-2 md:pt-8"></div>
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4 mt-2 md:mt-8 text-center">Welcome, {user.name}!</h2>
          <p className="text-lg md:text-xl font-medium mb-6 text-orange-100 text-center">Browse and unlock premium content from top creators. Support your favorites and enjoy exclusive media!</p>
          <div className="flex justify-center gap-4">
            <Button className="bg-white text-orange-600 hover:bg-orange-100 px-8 py-3 text-lg font-semibold rounded-full shadow-lg border-2 border-white">Browse Creators</Button>
          </div>
        </div>
      </div>

      {/* Top Bar */}
      <div className="container mx-auto px-4 flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-orange-500">All Premium Content</h2>
          <span className="text-gray-500 text-sm">{allContent.length} items</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Welcome, {user.name}</span>
          <Button onClick={onLogout} variant="outline" size="sm" className="border-orange-200 text-orange-600 hover:bg-orange-50">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="container mx-auto px-4 mb-8">
        <input
          type="text"
          placeholder="Search content, creators, or tags..."
          className="w-full md:w-1/2 px-4 py-3 rounded-lg border border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-400 text-lg shadow"
          // Add search logic as needed
        />
      </div>

      {/* All Content Grid from Firestore */}
      <div className="container mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {allContent.length === 0 ? (
            <div className="col-span-full text-center text-gray-500 py-8">
              No content found. Creators haven't uploaded any content yet.
            </div>
          ) : (
            allContent.map((content) => {
              const unlocked = isContentUnlocked(content.id);
              return (
                <Card key={content.id} className="overflow-hidden shadow-lg border-2 border-orange-100 hover:scale-105 transition-transform duration-200">
                  <CardHeader className="bg-gradient-to-r from-orange-100 to-orange-50">
                    <CardTitle className="text-lg text-gray-800 truncate">{content.title}</CardTitle>
                    <p className="text-gray-600 truncate">{content.description}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <Badge variant="secondary" className="bg-orange-100 text-orange-700">
                        <Star className="w-3 h-3 mr-1" />
                        {content.creatorId}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="relative w-full h-48 mb-2">
                      {content.mediaUrl && (
                        <img
                          src={content.mediaUrl}
                          alt={content.title}
                          className={`w-full h-48 object-cover rounded ${!unlocked ? 'filter blur-md brightness-75' : ''}`}
                        />
                      )}
                      {/* Price strip overlay */}
                      <div
                        className="absolute left-0 top-0 px-4 py-2 bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 text-white text-base font-bold shadow-lg rounded-br-2xl rounded-tl-2xl flex items-center gap-2"
                        style={{ pointerEvents: 'none', zIndex: 10 }}
                      >
                        ₹{content.price}
                      </div>
                      {!unlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <Lock className="w-10 h-10 text-white mb-2" />
                          <span className="text-white font-semibold">Unlock to view</span>
                        </div>
                      )}
                    </div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs text-gray-500">Unlocks: {content.unlocks}</span>
                    </div>
                    {unlocked ? (
                      <Button size="sm" className="bg-green-500 hover:bg-green-600 w-full mt-2" disabled>
                        Unlocked
                      </Button>
                    ) : (
                      <Button size="sm" className="bg-orange-500 hover:bg-orange-600 w-full mt-2" onClick={() => handleUnlock(content)}>
                        Unlock
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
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
