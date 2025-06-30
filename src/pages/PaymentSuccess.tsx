import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const PaymentSuccess = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const contentId = params.get("contentId");

  useEffect(() => {
    if (contentId) {
      // Redirect to the unlocked content page after a short delay
      const timeout = setTimeout(() => {
        navigate(`/content/${contentId}`);
      }, 1500);
      return () => clearTimeout(timeout);
    }
  }, [contentId, navigate]);

  return (
    <div style={{ textAlign: "center", marginTop: 40 }}>
      <h1>Payment Successful!</h1>
      <p>Your content is now unlocked.</p>
      {contentId && (
        <p>Redirecting to your content...</p>
      )}
    </div>
  );
};

export default PaymentSuccess;
