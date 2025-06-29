
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import LoginModal from "@/components/LoginModal";
import CreatorDashboard from "@/components/CreatorDashboard";
import ViewerDashboard from "@/components/ViewerDashboard";

const Index = () => {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [userType, setUserType] = useState(() => localStorage.getItem('userType'));

  const handleLogin = (user, type) => {
    setCurrentUser(user);
    setUserType(type);
    setIsLoginOpen(false);
    localStorage.setItem('currentUser', JSON.stringify(user));
    localStorage.setItem('userType', type);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setUserType(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userType');
  };

  if (currentUser) {
    if (userType === 'creator') {
      return <CreatorDashboard user={currentUser} onLogout={handleLogout} />;
    } else {
      return <ViewerDashboard user={currentUser} onLogout={handleLogout} />;
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-orange-100">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-orange-500">INFAN</h1>
            <span className="text-sm bg-orange-100 text-orange-600 px-2 py-1 rounded">Demo</span>
          </div>
          <Button 
            onClick={() => setIsLoginOpen(true)}
            className="bg-orange-500 hover:bg-orange-600 text-white"
          >
            Login / Join Now
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <div className="bg-gradient-to-r from-orange-500 to-orange-400 text-white rounded-3xl p-12 mb-8">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Create your account<br />
              and start earning now
            </h2>
            <div className="text-lg md:text-2xl font-medium mb-6 text-orange-100 drop-shadow">
              <span>Monetize your exclusive content. Grow your fanbase. Get paid instantly.</span>
            </div>
            <Button 
              onClick={() => setIsLoginOpen(true)}
              className="bg-white text-orange-500 hover:bg-orange-50 text-lg px-8 py-3 rounded-full shadow-lg"
            >
              Join Now
            </Button>
          </div>

          {/* Testimonials / Feature Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <Card className="bg-white/80 border-0 shadow-md">
              <CardContent className="p-6 flex flex-col items-center text-center">
                <br></br>
                <div className="font-semibold text-lg mb-1 text-orange-600">“INFAN made it so easy to earn from my videos!”</div>
                <div className="text-gray-600 text-sm">- Priya, Fitness Creator</div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 border-0 shadow-md">
              <CardContent className="p-6 flex flex-col items-center text-center">
                <br />
                <div className="font-semibold text-lg mb-1 text-orange-600">Instant payouts, premium support, and a growing audience!</div>
                <div className="text-gray-600 text-sm">- Raj, Musician</div>
              </CardContent>
            </Card>
          </div>

          {/* Featured Creators Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Example Creator Cards with blur+lock */}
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
              <Card key={c.name} className="relative overflow-hidden group hover:shadow-lg transition-all duration-300">
                <div className="aspect-square bg-gradient-to-br from-orange-100 to-orange-50 relative flex items-center justify-center">
                  <img src={c.img} alt={c.name} className="w-24 h-24 object-cover rounded-full border-4 border-orange-200 shadow-lg group-hover:scale-105 transition-transform duration-300" />
                  {/* Blur+lock overlay */}
                  <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center rounded-2xl">
                    <svg className="w-10 h-10 text-orange-400 mb-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 12V8a4 4 0 10-8 0v4M5 12h14a2 2 0 012 2v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4a2 2 0 012-2z" /></svg>
                    <span className="text-white font-semibold text-base bg-black/50 px-2 py-1 rounded shadow">Locked Preview</span>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-800 mb-1">{c.name}</h3>
                  <div className="text-gray-500 text-sm mb-2">{c.desc}</div>
                  <div className="flex justify-between items-center">
                    <span className="text-orange-600 font-bold">₹{c.price}</span>
                    <Button 
                      size="sm" 
                      className="bg-orange-500 hover:bg-orange-600 text-white rounded-full"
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
      <footer className="bg-white border-t border-orange-100 mt-12">
        <div className="container mx-auto px-4 py-6 flex flex-col md:flex-row justify-center md:justify-between items-center gap-2 text-sm text-gray-600">
          <div className="flex flex-wrap gap-4 justify-center">
            <a href="/ContactUs" className="hover:text-orange-600 underline">Contact Us</a>
            <a href="/ShippingPolicy" className="hover:text-orange-600 underline">Shipping Policy</a>
            <a href="/TermsAndConditions" className="hover:text-orange-600 underline">Terms & Conditions</a>
            <a href="/CancellationsAndRefunds" className="hover:text-orange-600 underline">Cancellations & Refunds</a>
            <a href="/PrivacyPolicy" className="hover:text-orange-600 underline">Privacy Policy</a>
          </div>
          <div className="mt-2 md:mt-0">&copy; {new Date().getFullYear()} INFAN. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
