import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import ViewerLoginModal from '@/components/ViewerLoginModal';
import PaymentModal from '../components/PaymentModal';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Copy, Lock, Unlock, CheckCircle, Link2 } from 'lucide-react';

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

    // Copy profile link
    const handleCopyLink = () => {
        const url = `${window.location.origin}/u/${creator.name?.toLowerCase()}`;
        navigator.clipboard.writeText(url);
        toast({ title: 'Profile link copied!', description: url });
    };

    // Responsive grid columns
    const gridCols = visibleContent.length > 1 ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3' : 'grid-cols-1';

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#232336] to-[#18181b] text-white flex flex-col items-center px-2 py-8">
            <div className="w-full max-w-4xl">
                {/* Hero/Profile Section */}
                <div className="flex flex-col items-center mb-10 relative bg-[#232336]/80 rounded-3xl shadow-2xl p-8 border border-emerald-500/10">
                    <div className="relative mb-4">
                        {creator.avatarUrl ? (
                            <img src={creator.avatarUrl} alt={creator.name} className="w-32 h-32 rounded-full border-4 border-emerald-500/40 shadow-xl object-cover" />
                        ) : (
                            <div className="w-32 h-32 rounded-full bg-emerald-500/20 flex items-center justify-center text-5xl font-bold text-emerald-500 shadow-xl">
                                {creator.name?.[0] || '?'}
                            </div>
                        )}
                        {viewer && (
                            <Button
                                onClick={handleViewerLogout}
                                className="absolute top-0 right-0 bg-[#232336] border border-emerald-500 text-emerald-500 font-bold rounded-xl px-4 py-1 text-sm shadow transition hover:bg-emerald-500 hover:text-white"
                            >
                                Logout
                            </Button>
                        )}
                    </div>
                    <h1 className="text-4xl font-extrabold text-emerald-500 mb-2 text-center drop-shadow">{creator.name}</h1>
                    <div className="text-white/80 text-lg mb-2 text-center max-w-xl">{creator.bio || 'Creator on INFAN'}</div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-sm text-white/50">infan.onrender.com/u/{creator.name?.toLowerCase()}</span>
                        <button onClick={handleCopyLink} className="ml-1 p-1 rounded hover:bg-emerald-500/20 transition" title="Copy profile link">
                            <Link2 className="w-4 h-4 text-emerald-500" />
                        </button>
                    </div>
                    {/* Optionally, add stats here in the future */}
                </div>

                {/* Content Gallery */}
                <div className={`grid ${gridCols} gap-8 mb-10`}>
                    {visibleContent.map(content => {
                        const isVideo = content.mediaUrl && content.mediaUrl.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
                        const isUnlocked = unlockedContent.has(content.id);
                        return (
                            <div key={content.id} className="relative group rounded-2xl overflow-hidden shadow-2xl border border-emerald-500/10 bg-[#232336]/80 flex flex-col">
                                {/* Media */}
                                <div className="relative w-full aspect-[4/3] bg-[#18181b] flex items-center justify-center">
                                    {content.mediaUrl ? (
                                        isVideo ? (
                                            <video
                                                ref={el => { if (el) videoRefs.current[content.id] = el; }}
                                                src={content.mediaUrl}
                                                className={`w-full h-full object-cover transition-all duration-300 ${!isUnlocked ? 'blur-md brightness-90 scale-105' : ''}`}
                                                tabIndex={-1}
                                                autoPlay
                                                muted
                                                loop
                                                playsInline
                                            />
                                        ) : (
                                            <img
                                                src={content.mediaUrl}
                                                alt={content.title}
                                                className={`w-full h-full object-cover transition-all duration-300 ${!isUnlocked ? 'blur-md scale-105' : ''}`}
                                            />
                                        )
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-2xl text-emerald-500/60">No Media</div>
                                    )}
                                    {/* Glassmorphism overlay for locked */}
                                    {!isUnlocked && (
                                        <div className="absolute inset-0 bg-[#232336]/60 backdrop-blur-md flex flex-col items-center justify-center gap-2">
                                            <Lock className="w-8 h-8 text-emerald-500 mb-1" />
                                            <span className="text-lg font-bold text-white">Locked</span>
                                            <Button className="bg-orange-400 text-white font-bold rounded-xl px-6 py-2 mt-2 shadow-lg hover:bg-orange-500 transition" onClick={() => handleUnlock(content)}>
                                                Unlock for ₹{content.price}
                                            </Button>
                                        </div>
                                    )}
                                    {/* Unlocked badge */}
                                    {isUnlocked && (
                                        <div className="absolute top-2 left-2 bg-emerald-500/90 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow">
                                            <CheckCircle className="w-4 h-4" /> Unlocked
                                            {unlockData[content.id] && (
                                                <span className="ml-1 text-white/80">({unlockData[content.id].remainingDays}d left)</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                                {/* Card Content */}
                                <div className="flex-1 flex flex-col p-4 gap-2">
                                    <div className="font-bold text-lg text-emerald-500 truncate" title={content.title}>{content.title}</div>
                                    <div className="text-white/80 text-sm line-clamp-2 min-h-[2.5em]">{content.description}</div>
                                    <div className="flex items-center justify-between mt-auto pt-2">
                                        <span className="bg-emerald-500/10 text-emerald-500 font-bold px-3 py-1 rounded-full text-sm">₹{content.price}</span>
                                        {/* Unlock button for mobile (if locked) */}
                                        {!isUnlocked && (
                                            <Button className="bg-orange-400 text-white font-bold rounded-xl px-4 py-2 md:hidden" onClick={() => handleUnlock(content)}>
                                                Unlock
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* See More Button */}
                {showSeeMoreButton && (
                    <div className="mt-8 text-center">
                        <Button
                            onClick={handleSeeMore}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl px-8 py-4 text-lg shadow-lg transition"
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
                    <div className="mt-6 p-4 bg-[#232336] rounded-xl border border-emerald-500/20">
                        <h3 className="text-emerald-500 font-bold mb-2">Your Purchased Content</h3>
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