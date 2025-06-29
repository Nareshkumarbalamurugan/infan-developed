import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function ContactUs() {
  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[70vh]">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Contact Us</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-gray-700">Have questions or need support? Reach out to us below:</p>
            <form className="space-y-4">
              <input className="w-full border rounded p-2" type="text" placeholder="Your Name" required />
              <input className="w-full border rounded p-2" type="email" placeholder="Your Email" required />
              <textarea className="w-full border rounded p-2" placeholder="Your Message" rows={4} required />
              <Button className="w-full bg-orange-500 hover:bg-orange-600">Send Message</Button>
            </form>
            <div className="mt-6 text-xs text-gray-500">
              Or email us at <a href="mailto:nareshkumarbalamurugan@gmail.com" className="text-orange-600 underline">nareshkumarbalamurugan@gmail.com</a>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
