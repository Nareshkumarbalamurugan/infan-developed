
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
          <div className="bg-gradient-to-r from-orange-500 to-orange-400 text-white rounded-3xl p-12 mb-12">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Create your account<br />
              and start earning now
            </h2>
            <Button 
              onClick={() => setIsLoginOpen(true)}
              className="bg-white text-orange-500 hover:bg-orange-50 text-lg px-8 py-3 rounded-full"
            >
              Join Now
            </Button>
          </div>

          {/* Featured Creators Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="relative overflow-hidden group hover:shadow-lg transition-all duration-300">
                <div className="aspect-square bg-gradient-to-br from-orange-100 to-orange-50 relative">
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-20 h-20 bg-orange-200 rounded-full flex items-center justify-center text-orange-600 font-bold text-xl">
                      C{i}
                    </div>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">Creator {i}</h3>
                  <div className="flex justify-between items-center">
                    <span className="text-orange-600 font-bold">₹200</span>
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
