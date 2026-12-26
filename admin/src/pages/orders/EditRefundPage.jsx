import React from "react";
import { useNavigate } from "react-router-dom";

/** Legacy route — refunds are operated from payment records. */
const EditRefundPage = () => {
  const navigate = useNavigate();
  React.useEffect(() => {
    navigate("/payments/transactions", { replace: true });
  }, [navigate]);
  return (
    <div className="text-zinc-500 text-sm">
      Redirecting to transactions…
    </div>
  );
};

export default EditRefundPage;
