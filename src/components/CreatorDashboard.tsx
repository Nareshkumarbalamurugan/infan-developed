
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Wallet, LogOut, Share, TrendingUp } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

const CreatorDashboard = ({ user, onLogout }) => {
  const [walletBalance, setWalletBalance] = useState(user.walletBalance);
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    price: ''
  });
  const [contents, setContents] = useState([
    {
      id: 1,
      title: "Premium Photo Set 1",
      description: "Exclusive content for subscribers",
      price: 200,
      unlocks: 15,
      earnings: 3000
    },
    {
      id: 2,
      title: "Behind the Scenes Video",
      description: "Special behind the scenes content",
      price: 150,
      unlocks: 8,
      earnings: 1200
    }
  ]);
  const { toast } = useToast();

  const handleUpload = (e) => {
    e.preventDefault();
    
    if (!uploadData.title || !uploadData.price) {
      toast({
        title: "Error",
        description: "Please fill in title and price",
        variant: "destructive"
      });
      return;
    }

    const newContent = {
      id: Date.now(),
      title: uploadData.title,
      description: uploadData.description,
      price: parseInt(uploadData.price),
      unlocks: 0,
      earnings: 0
    };

    setContents(prev => [newContent, ...prev]);
    setUploadData({ title: '', description: '', price: '' });
    
    toast({
      title: "Success!",
      description: "Content uploaded successfully",
    });
  };

  const handleWithdraw = () => {
    if (walletBalance <= 0) {
      toast({
        title: "Error",
        description: "No balance to withdraw",
        variant: "destructive"
      });
      return;
    }

    const withdrawAmount = walletBalance;
    setWalletBalance(0);
    
    toast({
      title: "Withdrawal Successful!",
      description: `₹${withdrawAmount} has been sent to your UPI ID: ${user.upiId}`,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-orange-100">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-orange-500">INFAN</h1>
            <span className="text-sm text-gray-500">Creator Dashboard</span>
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
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-r from-orange-500 to-orange-400 text-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100">Wallet Balance</p>
                  <p className="text-3xl font-bold">₹{walletBalance}</p>
                </div>
                <Wallet className="w-8 h-8 text-orange-200" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600">Total Content</p>
                  <p className="text-3xl font-bold text-orange-600">{contents.length}</p>
                </div>
                <Upload className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600">Total Earnings</p>
                  <p className="text-3xl font-bold text-orange-600">
                    ₹{contents.reduce((sum, content) => sum + content.earnings, 0)}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="upload" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="upload">Upload Content</TabsTrigger>
            <TabsTrigger value="content">My Content</TabsTrigger>
            <TabsTrigger value="wallet">Wallet</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Upload New Content
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <Label htmlFor="title">Content Title</Label>
                    <Input
                      id="title"
                      value={uploadData.title}
                      onChange={(e) => setUploadData(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter content title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={uploadData.description}
                      onChange={(e) => setUploadData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe your content"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="price">Price (₹)</Label>
                    <Input
                      id="price"
                      type="number"
                      value={uploadData.price}
                      onChange={(e) => setUploadData(prev => ({ ...prev, price: e.target.value }))}
                      placeholder="Set price for your content"
                    />
                  </div>
                  <div className="border-2 border-dashed border-orange-200 rounded-lg p-8 text-center">
                    <Upload className="w-12 h-12 text-orange-400 mx-auto mb-4" />
                    <p className="text-gray-600">Drag and drop files here, or browse</p>
                    <p className="text-sm text-gray-400 mt-2">Support images, videos up to 50MB</p>
                  </div>
                  <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600">
                    Upload Content
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content" className="mt-6">
            <div className="space-y-4">
              {contents.map((content) => (
                <Card key={content.id}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{content.title}</h3>
                        <p className="text-gray-600 mt-1">{content.description}</p>
                        <div className="flex gap-4 mt-3 text-sm text-gray-500">
                          <span>Price: ₹{content.price}</span>
                          <span>Unlocks: {content.unlocks}</span>
                          <span>Earnings: ₹{content.earnings}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Share className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="wallet" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Wallet Balance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-orange-600 mb-4">₹{walletBalance}</p>
                    <Button 
                      onClick={handleWithdraw}
                      className="w-full bg-orange-500 hover:bg-orange-600"
                      disabled={walletBalance <= 0}
                    >
                      Withdraw to UPI
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Shareable Profile Link</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-3 bg-gray-50 rounded border">
                      <p className="text-sm text-gray-600">infan.com/u/{typeof user.name === 'string' ? user.name.toLowerCase() : ''}</p>
                    </div>
                    <Button variant="outline" className="w-full">
                      <Share className="w-4 h-4 mr-2" />
                      Share Profile
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="profile" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Name</Label>
                  <Input value={user.name} readOnly />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input value={user.email} readOnly />
                </div>
                <div>
                  <Label>UPI ID</Label>
                  <Input value={user.upiId || 'Not set'} readOnly />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default CreatorDashboard;
