import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LoginModal from "@/components/LoginModal";
import CreatorDashboard from "@/components/CreatorDashboard";
import { getDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';

const Index = () => {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogin = async (user) => {
    const docSnap = await getDoc(doc(db, 'creators', user.uid));
    if (docSnap.exists()) {
      const creatorProfile = docSnap.data();
      setCurrentUser(creatorProfile);
      localStorage.setItem('currentUser', JSON.stringify(creatorProfile));
    } else {
      setCurrentUser(user);
      localStorage.setItem('currentUser', JSON.stringify(user));
    }
    setIsLoginOpen(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  if (currentUser) {
    return <CreatorDashboard user={currentUser} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-[#18181b] text-white flex flex-col">
      {/* Header */}
      <header className="bg-[#232336] shadow-sm border-b border-[#232336]">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-[#6366f1]">INFAN</h1>
          </div>
          <Button
            onClick={() => setIsLoginOpen(true)}
            className="bg-[#6366f1] text-white font-bold rounded-xl px-6 py-2 text-base"
          >
            Login / Join Now
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-14 px-4">
        <div className="container mx-auto text-center">
          <div className="bg-[#232336] text-white rounded-3xl p-8 md:p-12 mb-8 shadow-xl">
            <h2 className="text-3xl md:text-5xl font-extrabold mb-2">Create your account<br />and start earning now</h2>
            <div className="text-lg md:text-2xl font-semibold mb-2 text-[#6366f1]">For Creators Only</div>
            <div className="text-base md:text-xl font-medium mb-6 text-white/80">Monetize your exclusive content. Grow your fanbase. Get paid instantly.</div>
            <Button
              onClick={() => setIsLoginOpen(true)}
              className="bg-[#6366f1] text-white font-bold rounded-xl px-8 py-3 text-lg"
            >
              Join Now
            </Button>
          </div>

          {/* Testimonials / Feature Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <Card className="bg-[#232336] text-white border-0 shadow-xl">
              <CardContent className="p-6 flex flex-col items-center text-center">
                <div className="font-semibold text-lg mb-1 text-[#6366f1]">“INFAN made it so easy to earn from my videos!”</div>
                <div className="text-white/70 text-sm">- Priya, Fitness Creator</div>
              </CardContent>
            </Card>
            <Card className="bg-[#232336] text-white border-0 shadow-xl">
              <CardContent className="p-6 flex flex-col items-center text-center">
                <div className="font-semibold text-lg mb-1 text-[#6366f1]">Instant payouts, premium support, and a growing audience!</div>
                <div className="text-white/70 text-sm">- Raj, Musician</div>
              </CardContent>
            </Card>
          </div>

          {/* Featured Creators Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[{
              name: "PriyaFit",
              desc: "Exclusive fitness routines & diet plans",
              price: 299,
              img: "https://randomuser.me/api/portraits/women/44.jpg"
            }, {
              name: "RajBeats",
              desc: "Behind-the-scenes music & tutorials",
              price: 199,
              img: "https://randomuser.me/api/portraits/men/32.jpg"
            }, {
              name: "ArtBySara",
              desc: "Premium art timelapses & downloads",
              price: 249,
              img: "https://randomuser.me/api/portraits/women/68.jpg"
            }].map((c, i) => (
              <Card key={c.name} className="relative overflow-hidden bg-[#232336] text-white shadow-xl border-0 group">
                <div className="aspect-square bg-[#232336] relative flex items-center justify-center">
                  <img src={c.img} alt={c.name} className="w-24 h-24 object-cover rounded-full border-4 border-[#6366f1]/30 shadow-lg" />
                  {/* Blur+lock overlay */}
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center rounded-2xl">
                    <svg className="w-10 h-10 text-[#6366f1] mb-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 12V8a4 4 0 10-8 0v4M5 12h14a2 2 0 012 2v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4a2 2 0 012-2z" /></svg>
                    <span className="text-white font-semibold text-base bg-black/50 px-2 py-1 rounded shadow">Locked Preview</span>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-bold text-lg mb-1">{c.name}</h3>
                  <div className="text-white/80 text-sm mb-2">{c.desc}</div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#6366f1] font-bold text-lg">₹{c.price}</span>
                    <Button
                      size="sm"
                      className="bg-[#6366f1] text-white font-bold rounded-xl px-4 py-2"
                      onClick={() => setIsLoginOpen(true)}
                    >
                      Unlock
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLogin={handleLogin}
      />

      {/* Footer with policy links */}
      <footer className="bg-[#232336] border-t border-[#232336] mt-12">
        <div className="container mx-auto px-4 py-6 flex flex-col md:flex-row justify-center md:justify-between items-center gap-2 text-sm text-white/70">
          <div className="flex flex-wrap gap-4 justify-center">
            <a href="/ContactUs" className="hover:text-[#6366f1] underline">Contact Us</a>
            <a href="/ShippingPolicy" className="hover:text-[#6366f1] underline">Shipping Policy</a>
            <a href="/TermsAndConditions" className="hover:text-[#6366f1] underline">Terms & Conditions</a>
            <a href="/CancellationsAndRefunds" className="hover:text-[#6366f1] underline">Cancellations & Refunds</a>
            <a href="/PrivacyPolicy" className="hover:text-[#6366f1] underline">Privacy Policy</a>
          </div>
          <div className="mt-2 md:mt-0">&copy; {new Date().getFullYear()} INFAN. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
