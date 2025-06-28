import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CancellationsAndRefunds() {
  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[70vh]">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Cancellations and Refunds</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 mb-2">
              <b>Digital Content Policy:</b> All sales are final. Once content is unlocked or downloaded, cancellations and refunds are not possible. If you experience a technical issue or accidental purchase, please contact our support team at <a href="mailto:support@infan.com" className="text-orange-600 underline">support@infan.com</a> within 24 hours for review.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
