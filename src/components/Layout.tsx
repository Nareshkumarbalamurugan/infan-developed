
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-orange-50 to-white font-sans" style={{ fontFamily: 'Inter, Poppins, Rubik, sans-serif' }}>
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
      <footer className="w-full bg-white border-t border-[#FF7A1A] py-8 mt-16">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 text-[#FF6A00] font-extrabold text-2xl tracking-tight">
            INFAN
            <span className="text-gray-400 font-normal text-base ml-2">&copy; {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex flex-wrap gap-6 text-base text-[#4B5563] font-medium">
            <Link to="/PrivacyPolicy" className="hover:text-[#FF6A00] transition">Privacy Policy</Link>
            <Link to="/TermsAndConditions" className="hover:text-[#FF6A00] transition">Terms & Conditions</Link>
            <Link to="/ShippingPolicy" className="hover:text-[#FF6A00] transition">Shipping Policy</Link>
            <Link to="/CancellationsAndRefunds" className="hover:text-[#FF6A00] transition">Cancellations & Refunds</Link>
            <Link to="/ContactUs" className="hover:text-[#FF6A00] transition">Contact Us</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
