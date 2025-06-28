
import { useState } from 'react';
import { createOrder } from "../lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CreditCard, Smartphone, Wallet } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

const PaymentModal = ({ isOpen, onClose, content, onPaymentSuccess }) => {
  const [selectedMethod, setSelectedMethod] = useState('razorpay');
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  if (!content) return null;

  const handlePayment = async () => {
    setIsProcessing(true);
    toast({
      title: "Processing Payment...",
      description: "Please wait while we process your payment",
    });
    try {
      // 1. Call backend to create Razorpay order
      const order = await createOrder({
        amount: content.price,
        creatorId: content.creatorId || content.creatorName || "demo-creator",
        notes: { contentId: content.id, contentTitle: content.title },
      }) as any;

      // TypeScript: tell TS about Razorpay on window
      // @ts-ignore

      // 2. Load Razorpay script if not already loaded
      // @ts-ignore
      if (!window.Razorpay) {
        await new Promise(resolve => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = resolve;
          document.body.appendChild(script);
        });
      }

      // 3. Open Razorpay Checkout
      const options = {
        key: 'rzp_test_Qyeuq8WMWyUtaj', // TODO: Replace with your Razorpay public key
        amount: order.amount,
        currency: order.currency,
        order_id: order.id,
        name: 'INFAN',
        description: 'Unlock Content',
        handler: function (response) {
          toast({
            title: "Payment Initiated!",
            description: `Payment ID: ${response.razorpay_payment_id}`,
          });
        },
        prefill: {
          email: content.viewerEmail || '',
        },
        notes: {
          contentId: content.id,
          creatorId: content.creatorId || content.creatorName || "demo-creator",
        },
        theme: { color: '#ff9800' },
      };
      // @ts-ignore
      const rzp = new window.Razorpay(options);
      rzp.open();
      setIsProcessing(false);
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
      id: 'razorpay',
      name: 'Razorpay',
      description: 'UPI, Cards, Net Banking & More',
      icon: CreditCard
    },
    {
      id: 'upi',
      name: 'UPI',
      description: 'Pay directly with UPI',
      icon: Smartphone
    },
    {
      id: 'wallet',
      name: 'Wallet',
      description: 'Use your wallet balance',
      icon: Wallet
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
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
                <h3 className="font-semibold text-gray-800">{content.title}</h3>
                <p className="text-sm text-gray-600 mb-2">by {content.creatorName}</p>
                <div className="text-2xl font-bold text-orange-600">₹{content.price}</div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Methods */}
          <div className="space-y-2">
            <h4 className="font-semibold text-gray-700">Choose Payment Method</h4>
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
                      <div className="font-medium text-sm">{method.name}</div>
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
          <div className="flex gap-3 pt-4">
            <Button 
              variant="outline" 
              onClick={onClose}
              className="flex-1"
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button 
              onClick={handlePayment}
              className="flex-1 bg-orange-500 hover:bg-orange-600"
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
