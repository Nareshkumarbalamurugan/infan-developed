import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LoginModal from "@/components/LoginModal";
import CreatorDashboard from "@/components/CreatorDashboard";
import { getDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { CheckCircle, UploadCloud, Lock, Zap, Shield, Star, TrendingUp, Users, HelpCircle } from 'lucide-react';

const Index = () => {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  // Animated highlights for hero section
  const highlights = [
    'Instant payouts for creators',
    'Unlock exclusive content',
    'Grow your fanbase',
    'Secure payments',
    'No monthly fees',
    'Share your passion, earn instantly',
  ];
  const [highlightIndex, setHighlightIndex] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setHighlightIndex(i => (i + 1) % highlights.length);
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async (user) => {
    setLoading(true);
    try {
      const docSnap = await getDoc(doc(db, 'creators', user.uid));
      if (docSnap.exists()) {
        const creatorProfile = docSnap.data();
        setCurrentUser(creatorProfile);
        localStorage.setItem('currentUser', JSON.stringify(creatorProfile));
      } else {
        setCurrentUser(user);
        localStorage.setItem('currentUser', JSON.stringify(user));
      }
    } finally {
      setLoading(false);
      setIsLoginOpen(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setLoading(false);
    localStorage.removeItem('currentUser');
  };

  // Single return statement with conditional rendering
  return (
    <div className="min-h-screen bg-[#18181b] text-white flex flex-col">
      {loading ? (
        <div className="flex-1 flex items-center justify-center text-xl">Loading...</div>
      ) : currentUser ? (
        <CreatorDashboard user={currentUser} onLogout={handleLogout} />
      ) : (
        <>
          {/* Header */}
          <header className="bg-[#232336] shadow-sm border-b border-[#232336]">
            <div className="container mx-auto px-4 py-4 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-bold text-emerald-500">INFAN</h1>
              </div>
              <Button
                onClick={() => setIsLoginOpen(true)}
                className="bg-emerald-500 text-white font-bold rounded-xl px-6 py-2 text-base"
              >
                Login / Join Now
              </Button>
            </div>
          </header>

          {/* Hero Section */}
          <section className="w-full flex flex-col items-center justify-center py-16 px-4 bg-gradient-to-br from-[#232336] to-[#18181b]">
            <h1 className="text-5xl md:text-7xl font-extrabold text-emerald-500 mb-6 text-center drop-shadow">INFAN</h1>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4 text-center">The platform for creators & fans</h2>
            <div className="text-lg md:text-xl text-white/80 mb-8 text-center max-w-2xl">
              <span>Monetize your exclusive content, connect with your audience, and get paid instantly.</span>
              <br />
              <span className="inline-block mt-4 text-emerald-500 font-semibold transition-all duration-500 animate-pulse">{highlights[highlightIndex]}</span>
            </div>
            <div className="flex flex-col md:flex-row gap-4 justify-center">
              <Button
                className="bg-orange-400 hover:bg-orange-500 text-white font-bold rounded-xl px-8 py-4 text-lg shadow-lg transition"
                onClick={() => setIsLoginOpen(true)}
              >
                Join as Creator
              </Button>
              <Button
                variant="outline"
                className="border-emerald-500 text-emerald-500 font-bold rounded-xl px-8 py-4 text-lg shadow-lg transition"
                onClick={() => window.location.href = '/u/demo'}
              >
                Explore as Fan
              </Button>
            </div>
          </section>

          {/* After the hero section, add more homepage content */}
          <section className="w-full max-w-5xl mx-auto py-12 px-4">
            <h3 className="text-2xl md:text-3xl font-bold text-center text-emerald-500 mb-8">How INFAN Works</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <CheckCircle className="w-12 h-12 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">1. Sign Up</div>
                <div className="text-white/80 text-center">Create your free account as a creator or fan. No monthly fees, no hassle.</div>
              </div>
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <UploadCloud className="w-12 h-12 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">2. Upload & Share</div>
                <div className="text-white/80 text-center">Creators upload exclusive content and share their profile link with fans.</div>
              </div>
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <Lock className="w-12 h-12 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">3. Unlock & Earn</div>
                <div className="text-white/80 text-center">Fans unlock content instantly. Creators get paid directly to their wallet.</div>
              </div>
            </div>
            <h3 className="text-2xl md:text-3xl font-bold text-center text-emerald-500 mb-8">Why Choose INFAN?</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <Zap className="w-10 h-10 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">Instant Payouts</div>
                <div className="text-white/80 text-center">Withdraw your earnings anytime, no waiting period.</div>
              </div>
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <Shield className="w-10 h-10 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">Secure Payments</div>
                <div className="text-white/80 text-center">All transactions are encrypted and protected.</div>
              </div>
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <Star className="w-10 h-10 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">No Monthly Fees</div>
                <div className="text-white/80 text-center">Keep more of what you earn. Only a small platform fee per unlock.</div>
              </div>
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <TrendingUp className="w-10 h-10 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">Grow Your Audience</div>
                <div className="text-white/80 text-center">Share your profile link anywhere and reach more fans.</div>
              </div>
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <Users className="w-10 h-10 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">Premium Support</div>
                <div className="text-white/80 text-center">Get help fast from our dedicated support team.</div>
              </div>
              <div className="bg-[#232336] rounded-2xl p-6 text-white shadow-xl flex flex-col items-center transition-transform hover:scale-105">
                <CheckCircle className="w-10 h-10 mb-2 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                <div className="font-bold text-lg mb-1">Easy to Use</div>
                <div className="text-white/80 text-center">Simple, modern interface for creators and fans alike.</div>
              </div>
            </div>
            <h3 className="text-2xl md:text-3xl font-bold text-center text-emerald-500 mb-8">Frequently Asked Questions</h3>
            <Accordion type="single" collapsible className="max-w-2xl mx-auto">
              <AccordionItem value="q1">
                <AccordionTrigger className="transition-all duration-300 hover:bg-emerald-500/10 focus:bg-emerald-500/20 rounded-lg px-4 py-3 text-lg font-semibold flex items-center gap-2 no-underline hover:no-underline focus:no-underline">
                  <HelpCircle className="w-5 h-5 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                  How do I join as a creator?
                </AccordionTrigger>
                <AccordionContent className="transition-all duration-500 ease-in-out">
                  Click "Join as Creator" and follow the signup steps. You can start uploading content right away!
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q2">
                <AccordionTrigger className="transition-all duration-300 hover:bg-emerald-500/10 focus:bg-emerald-500/20 rounded-lg px-4 py-3 text-lg font-semibold flex items-center gap-2 no-underline hover:no-underline focus:no-underline">
                  <HelpCircle className="w-5 h-5 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                  How do fans unlock content?
                </AccordionTrigger>
                <AccordionContent className="transition-all duration-500 ease-in-out">
                  Fans can unlock content instantly using secure online payments. No account needed to browse creator profiles.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q3">
                <AccordionTrigger className="transition-all duration-300 hover:bg-emerald-500/10 focus:bg-emerald-500/20 rounded-lg px-4 py-3 text-lg font-semibold flex items-center gap-2 no-underline hover:no-underline focus:no-underline">
                  <HelpCircle className="w-5 h-5 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                  How fast are payouts?
                </AccordionTrigger>
                <AccordionContent className="transition-all duration-500 ease-in-out">
                  Payouts are processed instantly to your wallet. Withdraw anytime to your UPI or bank account.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q4">
                <AccordionTrigger className="transition-all duration-300 hover:bg-emerald-500/10 focus:bg-emerald-500/20 rounded-lg px-4 py-3 text-lg font-semibold flex items-center gap-2 no-underline hover:no-underline focus:no-underline">
                  <HelpCircle className="w-5 h-5 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                  Is there a monthly fee?
                </AccordionTrigger>
                <AccordionContent className="transition-all duration-500 ease-in-out">
                  No monthly fees! INFAN only charges a small platform fee per unlock.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q5">
                <AccordionTrigger className="transition-all duration-300 hover:bg-emerald-500/10 focus:bg-emerald-500/20 rounded-lg px-4 py-3 text-lg font-semibold flex items-center gap-2 no-underline hover:no-underline focus:no-underline">
                  <HelpCircle className="w-5 h-5 text-emerald-500 transition-colors duration-300 group-hover:text-white" />
                  Is my data secure?
                </AccordionTrigger>
                <AccordionContent className="transition-all duration-500 ease-in-out">
                  Yes, all data and payments are encrypted and protected with industry-standard security.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          <LoginModal
            isOpen={isLoginOpen}
            onClose={() => setIsLoginOpen(false)}
            onLogin={handleLogin}
          />

          {/* Footer with policy links */}
          <footer className="w-full bg-[#232336] text-white border-t border-emerald-500/10 py-6 mt-auto flex-shrink-0">
            <div className="container mx-auto px-4 py-6 flex flex-col md:flex-row justify-center md:justify-between items-center gap-2 text-sm text-white/70">
              <div className="flex flex-wrap gap-4 justify-center">
                <a href="/ContactUs" className="hover:text-emerald-500 underline">Contact Us</a>
                <a href="/ShippingPolicy" className="hover:text-emerald-500 underline">Shipping Policy</a>
                <a href="/TermsAndConditions" className="hover:text-emerald-500 underline">Terms & Conditions</a>
                <a href="/CancellationsAndRefunds" className="hover:text-emerald-500 underline">Cancellations & Refunds</a>
                <a href="/PrivacyPolicy" className="hover:text-emerald-500 underline">Privacy Policy</a>
              </div>
              <div className="mt-2 md:mt-0">&copy; {new Date().getFullYear()} INFAN. All rights reserved.</div>
            </div>
          </footer>
        </>
      )}
    </div>
  );
};

export default Index;
