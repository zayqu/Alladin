import React from "react";
import { useNavigate } from "react-router-dom";

/** Refunds are driven from payment rows — use Transactions → Mark refunded. */
const AddRefundPage = () => {
  const navigate = useNavigate();
  React.useEffect(() => {
    navigate("/payments/transactions", { replace: true });
  }, [navigate]);
  return (
    <div className="p-6 text-zinc-500 text-sm">
      Redirecting to transactions…
    </div>
  );
};

export default AddRefundPage;
