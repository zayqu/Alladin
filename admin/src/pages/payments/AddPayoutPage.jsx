import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

export default function AddPayoutPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = React.useState(false);
  const [form, setForm] = React.useState({
    type: "",
    recipient: "",
    email: "",
    invoiceRef: "",
    amount: "",
    currency: "TZS",
    method: "",
    date: "",
    bankName: "",
    accountNumber: "",
    routingCode: "",
    swiftCode: "",
    status: "pending",
    notes: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const bank_meta =
        form.method === "bank_transfer" || form.method === "swift"
          ? {
              bank_name: form.bankName || null,
              account_number: form.accountNumber || null,
              routing_code: form.routingCode || null,
              swift_code: form.method === "swift" ? form.swiftCode || null : null,
            }
          : undefined;

      await api.post("/api/v1/admin/addPayout", {
        payout_type: form.type,
        recipient_name: form.recipient,
        recipient_email: form.email || null,
        invoice_reference: form.invoiceRef || null,
        amount: Number(form.amount),
        currency_code: form.currency,
        payout_method: form.method,
        scheduled_date: form.date || null,
        status: form.status,
        notes: form.notes || null,
        bank_meta,
      });
      toast.success("Payout created");
      navigate("/payments/payouts");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create payout"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/payments/payouts"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div>
          <h1 className="admin-page-title">New Payout</h1>
          <p className="admin-page-subtitle">Record money you pay out</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Recipient
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">
                Type <span className="text-red-400">*</span>
              </label>
              <select
                required
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                className="admin-input w-full"
              >
                <option value="">Select type</option>
                <option value="vendor">Vendor Payment</option>
                <option value="staff">Staff Salary/Commission</option>
                <option value="refund">Customer Refund</option>
                <option value="commission">Sales Commission</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="admin-label">
                Recipient <span className="text-red-400">*</span>
              </label>
              <input
                required
                value={form.recipient}
                onChange={(e) => setForm((f) => ({ ...f, recipient: e.target.value }))}
                type="text"
                placeholder="e.g. Swiss Time SA"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">Email</label>
              <input
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                type="email"
                placeholder="e.g. vendor@company.com"
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">Reference / Invoice #</label>
              <input
                value={form.invoiceRef}
                onChange={(e) => setForm((f) => ({ ...f, invoiceRef: e.target.value }))}
                type="text"
                placeholder="e.g. INV-2024-0042"
                className="admin-input w-full font-mono"
              />
            </div>
          </div>
        </div>

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Payment Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">
                Amount <span className="text-red-400">*</span>
              </label>
              <input
                required
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="admin-input w-full"
              />
              <p className="text-xs text-zinc-500 mt-1">Converted to TZS using currency rates.</p>
            </div>
            <div>
              <label className="admin-label">Currency</label>
              <select
                value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                className="admin-input w-full"
              >
                <option value="USD">USD — US Dollar</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GBP">GBP — British Pound</option>
                <option value="TZS">TZS — Tanzanian Shilling</option>
              </select>
            </div>
            <div>
              <label className="admin-label">
                Method <span className="text-red-400">*</span>
              </label>
              <select
                required
                value={form.method}
                onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
                className="admin-input w-full"
              >
                <option value="">Select method</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="swift">SWIFT / International Wire</option>
                <option value="paypal">PayPal</option>
                <option value="mpesa">M-Pesa</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="admin-label">
                Scheduled date <span className="text-red-400">*</span>
              </label>
              <input
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                type="date"
                className="admin-input w-full"
              />
            </div>
          </div>
        </div>

        {form.method === "bank_transfer" || form.method === "swift" ? (
          <div className="admin-card p-5 space-y-4">
            <h2 className="admin-section-title">
              Bank Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="admin-label">Bank Name</label>
                <input
                  value={form.bankName}
                  onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
                  type="text"
                  className="admin-input w-full"
                />
              </div>
              <div>
                <label className="admin-label">Account Number</label>
                <input
                  value={form.accountNumber}
                  onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
                  type="text"
                  className="admin-input w-full font-mono"
                />
              </div>
              <div>
                <label className="admin-label">Routing / Sort Code</label>
                <input
                  value={form.routingCode}
                  onChange={(e) => setForm((f) => ({ ...f, routingCode: e.target.value }))}
                  type="text"
                  className="admin-input w-full font-mono"
                />
              </div>
              {form.method === "swift" ? (
                <div>
                  <label className="admin-label">SWIFT / BIC Code</label>
                  <input
                    value={form.swiftCode}
                    onChange={(e) => setForm((f) => ({ ...f, swiftCode: e.target.value }))}
                    type="text"
                    className="admin-input w-full font-mono"
                  />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Notes & Status
          </h2>
          <div>
            <label className="admin-label">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              className="admin-input w-full"
            >
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Internal Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
              placeholder="Any notes about this payment..."
              className="admin-input w-full resize-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <Link
            to="/payments/payouts"
            className="admin-btn-outline"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="admin-btn-primary"
          >
            {submitting ? "Creating…" : "Create Payout"}
          </button>
        </div>
      </form>
    </div>
  );
}
