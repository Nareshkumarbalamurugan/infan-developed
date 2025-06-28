import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsAndConditions() {
  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[70vh]">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Terms and Conditions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 mb-2">
              By using INFAN, you agree to our terms: All content is for personal use only. Do not redistribute or resell. Payments are processed securely. Creators are responsible for their content. INFAN is not liable for user-generated content. For full details, contact support.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
