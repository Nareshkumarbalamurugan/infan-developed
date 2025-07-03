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
        const saved = localStorage.getItem('viewerUser');
        return saved ? JSON.parse(saved) : null;
    });
    const [paymentModal, setPaymentModal] = useState({ isOpen: false, content: null });
    const [unlockedContent, setUnlockedContent] = useState(new Set());
    const [videoError, setVideoError] = useState({});
    const { toast } = useToast();
    const videoRefs = useRef({});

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

    // Fetch unlocked content for this viewer
    useEffect(() => {
        if (!viewer || !viewer.email) return;
        const fetchUnlocks = async () => {
            try {
                const q = query(collection(db, 'unlocks'), where('viewerId', '==', viewer.email));
                const snap = await getDocs(q);
                const unlockedIds = new Set(snap.docs.map(doc => doc.data().contentId));
                setUnlockedContent(unlockedIds);
            } catch (err) {
                setUnlockedContent(new Set());
                toast({ title: 'Error', description: 'Could not fetch unlocks', variant: 'destructive' });
            }
        };
        fetchUnlocks();
    }, [viewer]);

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
        setViewer(user);
        localStorage.setItem('viewerUser', JSON.stringify(user));
        setLoginOpen(false);
        if (pendingUnlock) {
            setPaymentModal({ isOpen: true, content: { ...pendingUnlock, creatorName: creator?.name, creatorId: creator?.email } });
            setPendingUnlock(null);
        }
    };

    const onPaymentSuccess = (contentId) => {
        setPaymentModal({ isOpen: false, content: null });
        // Optionally, show a toast or update UI to reflect unlock
    };

    if (!creator) {
        return <div className="min-h-screen flex items-center justify-center text-white">Loading creator profile...</div>;
    }

    return (
        <div className="min-h-screen bg-[#18181b] text-white flex flex-col items-center px-2 py-8">
            <div className="w-full max-w-3xl">
                <div className="flex flex-col items-center mb-8">
                    {creator.avatarUrl && (
                        <img src={creator.avatarUrl} alt={creator.name} className="w-24 h-24 rounded-full mb-4 border-4 border-[#6366f1]/30 shadow-lg" />
                    )}
                    <h1 className="text-3xl font-extrabold text-[#6366f1] mb-2">{creator.name}</h1>
                    <div className="text-white/80 mb-2">{creator.bio || 'Creator on INFAN'}</div>
                    <div className="text-sm text-white/50 mb-2">infan.onrender.com/u/{creator.name?.toLowerCase()}</div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {contents.map(content => {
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
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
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