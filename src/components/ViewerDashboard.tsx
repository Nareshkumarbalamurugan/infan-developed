
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogOut, Lock, Unlock, Heart, Star } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import PaymentModal from "@/components/PaymentModal";

const ViewerDashboard = ({ user, onLogout }) => {
  const [unlockedContent, setUnlockedContent] = useState(new Set([1])); // Pre-unlock one item
  const [paymentModal, setPaymentModal] = useState({ isOpen: false, content: null });
  const { toast } = useToast();

  const creators = [
    {
      id: 1,
      name: "Priya Sharma",
      image: "P",
      description: "Fashion & Lifestyle Creator",
      followers: "12.5K",
      content: [
        { id: 1, title: "Premium Photo Set", price: 200, type: "photo", preview: true },
        { id: 2, title: "Behind the Scenes Video", price: 150, type: "video", preview: false },
        { id: 3, title: "Exclusive Tutorial", price: 300, type: "video", preview: false }
      ]
    },
    {
      id: 2,
      name: "Anjali Patel",
      image: "A",
      description: "Fitness & Wellness Coach",
      followers: "8.2K",
      content: [
        { id: 4, title: "Workout Routine", price: 250, type: "video", preview: false },
        { id: 5, title: "Diet Plan Guide", price: 180, type: "document", preview: false }
      ]
    },
    {
      id: 3,
      name: "Sneha Reddy",
      image: "S",
      description: "Art & Photography",
      followers: "15.1K",
      content: [
        { id: 6, title: "Photography Masterclass", price: 400, type: "video", preview: false },
        { id: 7, title: "Digital Art Collection", price: 220, type: "photo", preview: false }
      ]
    }
  ];

  const handleUnlock = (content, creator) => {
    setPaymentModal({ isOpen: true, content: { ...content, creatorName: creator.name } });
  };

  const handlePaymentSuccess = (contentId) => {
    setUnlockedContent(prev => new Set([...prev, contentId]));
    setPaymentModal({ isOpen: false, content: null });
    toast({
      title: "Content Unlocked!",
      description: "You can now access this premium content",
    });
  };

  const isContentUnlocked = (contentId) => unlockedContent.has(contentId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-orange-100">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-orange-500">INFAN</h1>
            <span className="text-sm text-gray-500">Discover Creators</span>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">Welcome, {user.name}</span>
            <Button 
              onClick={onLogout}
              variant="outline"
              size="sm"
              className="border-orange-200 text-orange-600 hover:bg-orange-50"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-orange-500 to-orange-400 text-white rounded-2xl p-8 text-center">
            <h2 className="text-3xl font-bold mb-4">Discover Amazing Creators</h2>
            <p className="text-orange-100">Unlock exclusive content from your favorite creators</p>
          </div>
        </div>

        {/* Creators Grid */}
        <div className="space-y-8">
          {creators.map((creator) => (
            <Card key={creator.id} className="overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-orange-100 to-orange-50">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
                    {creator.image}
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-xl text-gray-800">{creator.name}</CardTitle>
                    <p className="text-gray-600">{creator.description}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <Badge variant="secondary" className="bg-orange-100 text-orange-700">
                        <Star className="w-3 h-3 mr-1" />
                        {creator.followers} followers
                      </Badge>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="border-orange-200 text-orange-600">
                    <Heart className="w-4 h-4 mr-1" />
                    Follow
                  </Button>
                </div>
              </CardHeader>
              
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4 text-gray-800">Exclusive Content</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {creator.content.map((content) => (
                    <Card key={content.id} className="relative overflow-hidden group">
                      <div className="aspect-square bg-gradient-to-br from-orange-100 to-orange-50 relative">
                        {!isContentUnlocked(content.id) && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                            <Lock className="w-8 h-8 text-white" />
                          </div>
                        )}
                        <div className="absolute top-2 right-2">
                          {isContentUnlocked(content.id) ? (
                            <Badge className="bg-green-500">
                              <Unlock className="w-3 h-3 mr-1" />
                              Unlocked
                            </Badge>
                          ) : (
                            <Badge className="bg-orange-500">
                              ₹{content.price}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <CardContent className="p-4">
                        <h4 className="font-semibold text-sm mb-2">{content.title}</h4>
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-gray-500 capitalize">{content.type}</span>
                          {isContentUnlocked(content.id) ? (
                            <Button size="sm" className="bg-green-500 hover:bg-green-600">
                              View
                            </Button>
                          ) : (
                            <Button 
                              size="sm" 
                              className="bg-orange-500 hover:bg-orange-600"
                              onClick={() => handleUnlock(content, creator)}
                            >
                              Unlock
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <PaymentModal 
        isOpen={paymentModal.isOpen}
        onClose={() => setPaymentModal({ isOpen: false, content: null })}
        content={paymentModal.content}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
};

export default ViewerDashboard;
