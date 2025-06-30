import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ContentView = () => {
  const { contentId } = useParams();
  const [content, setContent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const { db } = await import("../lib/firebase");
        const { doc, getDoc } = await import("firebase/firestore");
        const snap = await getDoc(doc(db, "contents", contentId));
        if (snap.exists()) {
          setContent({ id: snap.id, ...snap.data() });
        } else {
          setContent(null);
        }
      } catch (err) {
        setContent(null);
      } finally {
        setLoading(false);
      }
    };
    if (contentId) fetchContent();
  }, [contentId]);

  if (loading) return <div className="text-center mt-20">Loading content...</div>;
  if (!content) return <div className="text-center mt-20 text-red-500">Content not found.</div>;

  return (
    <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-orange-50 to-white">
      <Card className="max-w-xl w-full shadow-xl border border-orange-200 bg-white rounded-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-[#22223B]">{content.title}</CardTitle>
          <div className="text-base text-[#4B5563] mb-2">{content.description}</div>
        </CardHeader>
        <CardContent>
          {content.mediaUrl && (
            content.mediaUrl.match(/\.(mp4|webm|ogg)(\?.*)?$/i) ? (
              <video src={content.mediaUrl} controls className="w-full rounded-lg mb-4" />
            ) : (
              <img src={content.mediaUrl} alt={content.title} className="w-full rounded-lg mb-4" />
            )
          )}
          {content.mediaUrl && (
            <a
              href={content.mediaUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-4 py-2 mb-2 bg-orange-500 text-white rounded-lg font-semibold shadow hover:bg-orange-600 transition-colors duration-150"
              style={{ textAlign: 'center' }}
            >
              Download
            </a>
          )}
          <div className="text-sm text-gray-500">By: {content.name || content.creatorName || content.creatorId}</div>
          <div className="text-sm text-gray-400 mt-2">Price: ₹{content.price}</div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentView;
