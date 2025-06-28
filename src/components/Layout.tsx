
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-orange-50 to-white">
      {/* Header with Home link */}
      <header className="w-full py-4 border-b border-orange-100 bg-white mb-4">
        <div className="container mx-auto px-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-orange-600 hover:underline">INFAN</Link>
          <Button asChild variant="outline" className="ml-4">
            <Link to="/">Home</Link>
          </Button>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="bg-white border-t border-orange-100 mt-12">
        <div className="container mx-auto px-4 py-6 flex flex-col md:flex-row justify-center md:justify-between items-center gap-2 text-sm text-gray-600">
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/ContactUs" className="hover:text-orange-600 underline">Contact Us</Link>
            <Link to="/ShippingPolicy" className="hover:text-orange-600 underline">Shipping Policy</Link>
            <Link to="/TermsAndConditions" className="hover:text-orange-600 underline">Terms & Conditions</Link>
            <Link to="/CancellationsAndRefunds" className="hover:text-orange-600 underline">Cancellations & Refunds</Link>
            <Link to="/PrivacyPolicy" className="hover:text-orange-600 underline">Privacy Policy</Link>
          </div>
          <div className="mt-2 md:mt-0">&copy; {new Date().getFullYear()} INFAN. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
