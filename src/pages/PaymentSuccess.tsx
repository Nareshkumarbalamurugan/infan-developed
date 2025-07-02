import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { verifyPayment } from "../lib/api";

const PaymentSuccess = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const contentId = params.get("contentId");
  const orderId = params.get("order_id") || params.get("orderId");
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function unlock() {
      if (!orderId) {
        setStatus("error");
        setError("Missing order ID. Please contact support.");
        return;
      }
      try {
        await verifyPayment(orderId);
        setStatus("success");
        // Redirect to the unlocked content page after a short delay
        setTimeout(() => {
          if (contentId) navigate(`/content/${contentId}`);
        }, 1500);
      } catch (e: any) {
        setStatus("error");
        setError(e.message || "Verification failed. Please try again.");
      }
    }
    unlock();
    // eslint-disable-next-line
  }, [orderId, contentId, navigate]);

  return (
    <div style={{ textAlign: "center", marginTop: 40 }}>
      <h1>Payment Successful!</h1>
      {status === "loading" && <p>Verifying your payment and unlocking content...</p>}
      {status === "success" && <p>Your content is now unlocked. Redirecting...</p>}
      {status === "error" && <>
        <p style={{ color: "red" }}>There was a problem unlocking your content.</p>
        <p>{error}</p>
        <p>Please contact support if you were charged but did not get access.</p>
      </>}
    </div>
  );
};

export default PaymentSuccess;
