import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Filter } from 'lucide-react';
import { Tooltip } from '@radix-ui/react-tooltip';
import { LogOut, Lock, Unlock, Heart, Star } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import PaymentModal from "@/components/PaymentModal";
import { useParams } from 'react-router-dom';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import ViewerLoginModal from './ViewerLoginModal';

const ViewerDashboard = ({ user, onLogout }) => {
  const { username } = useParams();
  const [creator, setCreator] = useState(null);
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("date-desc");
  const [showLockInfo, setShowLockInfo] = useState(null); // contentId for mini modal
  const [unlockedContent, setUnlockedContent] = useState(new Set());
  const [paymentModal, setPaymentModal] = useState({ isOpen: false, content: null });
  const [showUnlockedCard, setShowUnlockedCard] = useState(null); // content to show after payment
  const { toast } = useToast();
  const [viewer, setViewer] = useState(() => {
    const saved = localStorage.getItem('viewerUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingUnlock, setPendingUnlock] = useState(null);

  useEffect(() => {
    const fetchCreatorAndContent = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!username) {
          setError('No creator specified.');
          setLoading(false);
          return;
        }
        // Fetch creator profile by username
        const creatorQ = query(collection(db, 'creators'), where('name', '==', username));
        const creatorSnap = await getDocs(creatorQ);
        if (creatorSnap.empty) {
          setError('Creator not found.');
          setLoading(false);
          return;
        }
        const creatorData = creatorSnap.docs[0].data();
        setCreator(creatorData);
        // Fetch only this creator's content
        const contentQ = query(collection(db, 'contents'), where('creatorId', '==', creatorData.email));
        const contentSnap = await getDocs(contentQ);
        setContents(contentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        setError('Failed to load creator content.');
      } finally {
        setLoading(false);
      }
    };
    fetchCreatorAndContent();
  }, [username]);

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

  // Unlock button handler
  const handleUnlock = (content) => {
    if (!viewer) {
      setPendingUnlock(content);
      setLoginOpen(true);
      return;
    }
    setPaymentModal({ isOpen: true, content: { ...content, creatorName: content.creatorId } });
  };

  // After viewer login
  const handleViewerLogin = (user) => {
    setViewer(user);
    localStorage.setItem('viewerUser', JSON.stringify(user));
    setLoginOpen(false);
    if (pendingUnlock) {
      // Continue unlock/payment flow for the pending content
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
      setPendingUnlock(null);
      // Find the unlocked content and show it in a card
      const unlocked = allContent.find(c => c.id === pendingUnlock.id);
      setShowUnlockedCard(unlocked ? { ...unlocked, creatorName: unlocked.creatorId } : null);
      toast({
        title: "Content Unlocked!",
        description: "You can now access this premium content",
      });
    }
    setPaymentModal({ isOpen: false, content: null });
  };

  const isContentUnlocked = (contentId) => unlockedContent.has(contentId);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-white">Loading creator content...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-400">{error}</div>;

  return (
    <div className="min-h-screen bg-[#18181b] text-white flex flex-col items-center px-2 py-8">
      <div className="w-full max-w-3xl">
        <div className="flex flex-col items-center mb-8">
          {creator?.avatarUrl && (
            <img src={creator.avatarUrl} alt={creator.name} className="w-24 h-24 rounded-full mb-4 border-4 border-[#6366f1]/30 shadow-lg" />
          )}
          <h1 className="text-3xl font-extrabold text-[#6366f1] mb-2">{creator?.name}</h1>
          <div className="text-white/80 mb-2">{creator?.bio || 'Creator on INFAN'}</div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {contents.map(content => {
            const isUnlocked = isContentUnlocked(content.id);
            const isVideo = content.mediaUrl && /\\.(mp4|webm|ogg)$/i.test(content.mediaUrl);
            return (
              <div key={content.id} className="bg-[#232336] text-white border border-white/20 rounded-2xl shadow-xl p-4 flex flex-col gap-2">
                <div className="font-bold text-lg">{content.title}</div>
                <div className="text-white/80 text-sm">{content.description}</div>
                {content.mediaUrl && (
                  <div className="my-2">
                    {isUnlocked ? (
                      isVideo ? (
                        <video controls className="w-full h-40 object-cover rounded-xl">
                          <source src={content.mediaUrl} type="video/mp4" />
                          Your browser does not support the video tag.
                        </video>
                      ) : (
                        <img src={content.mediaUrl} alt={content.title} className="w-full h-40 object-cover rounded-xl" />
                      )
                    ) : (
                      <div className="w-full h-40 bg-black/40 flex items-center justify-center rounded-xl text-white/60 text-lg">
                        Locked Content
                      </div>
                    )}
                  </div>
                )}
                <div className="flex justify-between items-center mt-2">
                  <span className="text-[#6366f1] font-bold text-lg">₹{content.price}</span>
                  {!isUnlocked && (
                    <Button className="bg-[#6366f1] text-white font-bold rounded-xl px-4 py-2" onClick={() => handleUnlock(content)}>
                      Unlock
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <ViewerLoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} onLogin={handleViewerLogin} />
    </div>
  );
};

export default ViewerDashboard;
