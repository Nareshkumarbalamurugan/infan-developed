import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ShippingPolicy() {
  return (
    <Layout>
      <div className="flex items-center justify-center min-h-[70vh]">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Shipping Policy</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700">
              <b>Digital Products Only:</b> All content and services on INFAN are delivered digitally. No physical shipping is involved. Upon successful payment, you will receive instant access to your purchased content via your account dashboard.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
