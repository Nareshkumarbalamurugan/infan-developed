import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import ViewerLoginModal from '@/components/ViewerLoginModal';
import PaymentModal from '../components/PaymentModal';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

const CreatorProfilePage = () => {
    const { username } = useParams();
    const [creator, setCreator] = useState(null);
    const [contents, setContents] = useState([]);
    const [loginOpen, setLoginOpen] = useState(false);
    const [pendingUnlock, setPendingUnlock] = useState(null);
    const [viewer, setViewer] = useState(() => {
        try {
            const saved = localStorage.getItem('viewerUser');
            return saved ? JSON.parse(saved) : null;
        } catch (error) {
            console.error('Error parsing viewer from localStorage:', error);
            return null;
        }
    });
    const [paymentModal, setPaymentModal] = useState({ isOpen: false, content: null });
    const [unlockedContent, setUnlockedContent] = useState(new Set());
    const [unlockData, setUnlockData] = useState({});
    const [videoError, setVideoError] = useState({});
    const [showAllContent, setShowAllContent] = useState(false);
    const { toast } = useToast();
    const videoRefs = useRef({});

    // Constants for the feature
    const PREVIEW_LIMIT = 3;
    const PURCHASE_ACCESS_DAYS = 14;

    useEffect(() => {
        const fetchCreator = async () => {
            // Assume username is unique and stored in 'creators' collection
            const q = query(collection(db, 'creators'), where('name', '==', username));
            const snap = await getDocs(q);
            if (!snap.empty) {
                setCreator(snap.docs[0].data());
                // Fetch content for this creator
                const contentQ = query(collection(db, 'contents'), where('creatorId', '==', snap.docs[0].data().email));
                const contentSnap = await getDocs(contentQ);
                setContents(contentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            }
        };
        fetchCreator();
    }, [username]);

    // Fetch unlocked content for this viewer with purchase date check
    useEffect(() => {
        if (!viewer || !viewer.email) {
            console.log('No viewer or viewer email, skipping unlock fetch');
            return;
        }
        console.log('Fetching unlocks for viewer:', viewer.email);
        const fetchUnlocks = async () => {
            try {
                const q = query(collection(db, 'unlocks'), where('viewerId', '==', viewer.email));
                const snap = await getDocs(q);
                const now = new Date();
                const validUnlocks = snap.docs.filter(doc => {
                    try {
                        const unlockData = doc.data();
                        const purchaseDate = unlockData.purchaseDate ? new Date(unlockData.purchaseDate.toDate()) : new Date();
                        const daysSincePurchase = (now.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24);
                        return daysSincePurchase <= PURCHASE_ACCESS_DAYS;
                    } catch (error) {
                        console.error('Error processing unlock data:', error);
                        return false;
                    }
                });
                const unlockedIds = new Set(validUnlocks.map(doc => doc.data().contentId));
                setUnlockedContent(unlockedIds);

                // Store unlock data with dates for display
                const unlockDataMap = {};
                validUnlocks.forEach(doc => {
                    try {
                        const data = doc.data();
                        const purchaseDate = data.purchaseDate ? new Date(data.purchaseDate.toDate()) : new Date();
                        const daysSincePurchase = (now.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24);
                        const remainingDays = Math.ceil(PURCHASE_ACCESS_DAYS - daysSincePurchase);
                        unlockDataMap[data.contentId] = { purchaseDate, remainingDays };
                        console.log(`Content ${data.contentId}: ${remainingDays} days remaining`);
                    } catch (error) {
                        console.error('Error processing unlock data for display:', error);
                    }
                });
                setUnlockData(unlockDataMap);
            } catch (err) {
                console.error('Error fetching unlocks:', err);
                setUnlockedContent(new Set());
                toast({ title: 'Error', description: 'Could not fetch unlocks', variant: 'destructive' });
            }
        };
        fetchUnlocks();
    }, [viewer, toast]);

    useEffect(() => {
        contents.forEach(content => {
            const el = videoRefs.current[content.id];
            const isVideo = content.mediaUrl && content.mediaUrl.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
            const isUnlocked = unlockedContent.has(content.id);
            if (el && isVideo && !isUnlocked) {
                el.muted = true;
                el.autoplay = true;
                el.playsInline = true;
                el.loop = true;
                el.play().catch(() => { });
            }
        });
    }, [contents, unlockedContent]);

    const handleUnlock = (content) => {
        if (!viewer) {
            setPendingUnlock(content);
            setLoginOpen(true);
            return;
        }
        setPaymentModal({ isOpen: true, content: { ...content, creatorName: creator?.name, creatorId: creator?.email } });
    };

    const handleViewerLogin = (user) => {
        console.log('Viewer login successful:', user);
        setViewer(user);
        localStorage.setItem('viewerUser', JSON.stringify(user));
        setLoginOpen(false);
        setShowAllContent(true); // Show all content after login
        if (pendingUnlock) {
            setPaymentModal({ isOpen: true, content: { ...pendingUnlock, creatorName: creator?.name, creatorId: creator?.email } });
            setPendingUnlock(null);
        }
    };

    const onPaymentSuccess = (contentId) => {
        setPaymentModal({ isOpen: false, content: null });
        // Add the newly unlocked content to the set
        setUnlockedContent(prev => new Set([...prev, contentId]));
        toast({
            title: 'Content Unlocked!',
            description: `You can access this content for ${PURCHASE_ACCESS_DAYS} days.`,
        });
    };

    const handleSeeMore = () => {
        if (!viewer) {
            setLoginOpen(true);
        } else {
            setShowAllContent(true);
        }
    };

    // Determine which content to show
    const getVisibleContent = () => {
        if (viewer && showAllContent) {
            return contents; // Show all content for logged users
        }
        return contents.slice(0, PREVIEW_LIMIT); // Show only first 3 for non-logged users
    };

    const visibleContent = getVisibleContent();
    const hasMoreContent = contents.length > PREVIEW_LIMIT;
    const showSeeMoreButton = !viewer || (!showAllContent && hasMoreContent);

    if (!creator) {
        return <div className="min-h-screen flex items-center justify-center text-white">Loading creator profile...</div>;
    }

    // Viewer logout handler
    const handleViewerLogout = () => {
        setViewer(null);
        setShowAllContent(false);
        localStorage.removeItem('viewerUser');
    };

    return (
        <div className="min-h-screen bg-[#18181b] text-white flex flex-col items-center px-2 py-8">
            <div className="w-full max-w-3xl">
                <div className="flex flex-col items-center mb-8 relative">
                    {creator.avatarUrl && (
                        <img src={creator.avatarUrl} alt={creator.name} className="w-24 h-24 rounded-full mb-4 border-4 border-[#6366f1]/30 shadow-lg" />
                    )}
                    <h1 className="text-3xl font-extrabold text-[#6366f1] mb-2">{creator.name}</h1>
                    <div className="text-white/80 mb-2">{creator.bio || 'Creator on INFAN'}</div>
                    <div className="text-sm text-white/50 mb-2">infan.onrender.com/u/{creator.name?.toLowerCase()}</div>
                    {/* Logout button for viewer */}
                    {viewer && (
                        <Button
                            onClick={handleViewerLogout}
                            className="absolute top-0 right-0 bg-[#232336] border border-[#6366f1] text-[#6366f1] font-bold rounded-xl px-4 py-1 text-sm shadow transition hover:bg-[#6366f1] hover:text-white"
                        >
                            Logout
                        </Button>
                    )}
                </div>

                <div className="space-y-6">
                    {visibleContent.map(content => {
                        const isVideo = content.mediaUrl && content.mediaUrl.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
                        const isUnlocked = unlockedContent.has(content.id);
                        console.log('Rendering content', content.id, { isUnlocked, isVideo, mediaUrl: content.mediaUrl });
                        return (
                            <Card key={content.id} className="bg-[#232336] text-white border border-white/20 rounded-2xl shadow-xl">
                                <CardContent className="p-4 flex flex-col gap-2">
                                    <div className="font-bold text-lg">{content.title}</div>
                                    <div className="text-white/80 text-sm">{content.description}</div>

                                    {content.mediaUrl && (
                                        <div className="my-2">
                                            {isVideo ? (
                                                <div className="relative w-full h-40">
                                                    <video
                                                        ref={el => { if (el) videoRefs.current[content.id] = el; }}
                                                        src={content.mediaUrl}
                                                        className={`w-full h-40 object-cover rounded-xl ${!isUnlocked ? 'blur-sm brightness-95 pointer-events-none select-none' : ''}`}
                                                        tabIndex={-1}
                                                        autoPlay
                                                        muted
                                                        loop
                                                        playsInline
                                                    />
                                                    {!isUnlocked && (
                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                            <span className="bg-black/60 text-white px-3 py-1 rounded-xl text-lg font-bold">Locked Video</span>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <img src={content.mediaUrl} alt={content.title} className={`w-full h-40 object-cover rounded-xl ${!isUnlocked ? 'blur-sm' : ''}`} />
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
                                        {isUnlocked && (
                                            <div className="text-green-400 text-sm font-medium flex items-center gap-1">
                                                <span>✓ Unlocked</span>
                                                {unlockData[content.id] && (
                                                    <span className="text-xs text-green-300">
                                                        ({unlockData[content.id].remainingDays} days left)
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* See More Button */}
                {showSeeMoreButton && (
                    <div className="mt-8 text-center">
                        <Button
                            onClick={handleSeeMore}
                            className="bg-[#6366f1] hover:bg-[#4f46e5] text-white font-bold rounded-xl px-8 py-4 text-lg shadow-lg transition"
                        >
                            {!viewer ? 'Login to See More' : 'See More Content'}
                        </Button>
                        {!viewer && (
                            <p className="text-white/60 text-sm mt-2">
                                Login to access all content and your purchased items for {PURCHASE_ACCESS_DAYS} days
                            </p>
                        )}
                    </div>
                )}

                {/* Show unlocked content info for logged users */}
                {viewer && unlockedContent.size > 0 && (
                    <div className="mt-6 p-4 bg-[#232336] rounded-xl border border-[#6366f1]/20">
                        <h3 className="text-[#6366f1] font-bold mb-2">Your Purchased Content</h3>
                        <p className="text-white/80 text-sm">
                            You have {unlockedContent.size} unlocked item{unlockedContent.size > 1 ? 's' : ''} that you can access for {PURCHASE_ACCESS_DAYS} days from purchase date.
                        </p>
                    </div>
                )}
            </div>
            <PaymentModal
                isOpen={paymentModal.isOpen}
                onClose={() => setPaymentModal({ isOpen: false, content: null })}
                content={paymentModal.content}
                onPaymentSuccess={onPaymentSuccess}
            />
            <ViewerLoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} onLogin={handleViewerLogin} />
        </div>
    );
};

export default CreatorProfilePage; 