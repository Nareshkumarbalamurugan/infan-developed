import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPolicy() {
  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[70vh]">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Privacy Policy</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 mb-2">
              We respect your privacy. Your data is used only to provide and improve our services. We do not sell or share your personal information with third parties except as required by law or to process payments. For questions, contact <a href="mailto:support@infan.com" className="text-orange-600 underline">support@infan.com</a>.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
