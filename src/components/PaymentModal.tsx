

import { useState } from 'react';
import { getAuth } from "firebase/auth";
import { createOrder } from "../lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CreditCard, Smartphone, Wallet } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";


const PaymentModal = ({ isOpen, onClose, content, onPaymentSuccess }) => {
  const [selectedMethod, setSelectedMethod] = useState('cashfree');
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  if (!content) return null;

  const handlePayment = async () => {
    console.log("handlePayment called", content);
    setIsProcessing(true);
    toast({
      title: "Processing Payment...",
      description: "Please wait while we process your payment",
    });
    try {
      // 1. Call backend to create Cashfree order
      // Get the logged-in user's email
      const auth = getAuth();
      const user = auth.currentUser;
      const viewerEmail = user?.email || "test@example.com";
      const order = await createOrder({
        amount: content.price,
        creatorId: content.creatorId || content.creatorName || "demo-creator",
        notes: { contentId: content.id, contentTitle: content.title, viewerEmail },
      }) as any;

      // 2. Open Cashfree v3 Checkout (correct usage)
      if (!window.Cashfree) {
        toast({
          title: "Payment Error",
          description: "Cashfree SDK not loaded. Please refresh the page.",
          variant: "destructive"
        });
        setIsProcessing(false);
        return;
      }
      // v3 SDK integration (Cashfree v3 Web SDK)
      const cashfree = window.Cashfree({ mode: "production" }); // or "sandbox" as needed
      cashfree.checkout({
        paymentSessionId: order.payment_session_id,
        redirectTarget: '_self',
      }).then((result) => {
        if (result && result.paymentDetails && result.paymentDetails.order && result.paymentDetails.order.status === 'PAID') {
          onPaymentSuccess(content.id);
        } else {
          toast({ title: 'Payment Failed', description: 'Payment was not successful.', variant: 'destructive' });
        }
        setIsProcessing(false);
      }).catch((err) => {
        toast({ title: 'Payment Failed', description: err.message || 'Please try again later', variant: 'destructive' });
        setIsProcessing(false);
      });
    } catch (err) {
      toast({
        title: "Payment Failed",
        description: err.message || "Please try again later",
        variant: "destructive"
      });
      setIsProcessing(false);
    }
  };

  const paymentMethods = [
    {
      id: 'cashfree',
      name: 'Cashfree',
      description: 'UPI, Cards, Net Banking & More',
      icon: CreditCard
    }
    // Add more methods if Cashfree supports them
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-xs sm:max-w-md md:max-w-lg overflow-y-auto" style={{ maxHeight: '90vh' }}>
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold text-orange-600">
            Unlock Premium Content
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Content Details */}
          <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-4">
              <div className="text-center">
                <h3 className="font-semibold text-gray-800 text-base sm:text-lg">{content.title}</h3>
                <p className="text-xs sm:text-sm text-gray-600 mb-2">by {content.creatorName}</p>
                <div className="text-xl sm:text-2xl font-bold text-orange-600">₹{content.price}</div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Methods */}
          <div className="space-y-2">
            <h4 className="font-semibold text-gray-700 text-sm sm:text-base">Choose Payment Method</h4>
            {paymentMethods.map((method) => (
              <Card 
                key={method.id}
                className={`cursor-pointer transition-all ${
                  selectedMethod === method.id 
                    ? 'border-orange-500 bg-orange-50' 
                    : 'border-gray-200 hover:border-orange-300'
                }`}
                onClick={() => setSelectedMethod(method.id)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center space-x-3">
                    <method.icon className={`w-5 h-5 ${
                      selectedMethod === method.id ? 'text-orange-600' : 'text-gray-500'
                    }`} />
                    <div className="flex-1">
                      <div className="font-medium text-xs sm:text-sm">{method.name}</div>
                      <div className="text-xs text-gray-500">{method.description}</div>
                    </div>
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedMethod === method.id 
                        ? 'border-orange-500 bg-orange-500' 
                        : 'border-gray-300'
                    }`}>
                      {selectedMethod === method.id && (
                        <div className="w-full h-full rounded-full bg-white scale-50"></div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button 
              variant="outline" 
              onClick={onClose}
              className="flex-1 py-3 text-base"
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button 
              onClick={handlePayment}
              className="flex-1 bg-orange-500 hover:bg-orange-600 py-3 text-base"
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : `Pay ₹${content.price}`}
            </Button>
          </div>

          {/* Security Note */}
          <div className="text-center text-xs text-gray-500 pt-2">
            <p>🔒 Your payment is secured with 256-bit SSL encryption</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentModal;
