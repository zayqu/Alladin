import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { classList } from "@/hooks/vueCompat";

export default function AddGroupPage() {
  const navigate = useNavigate();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [discount, setDiscount] = React.useState("");
  const [minOrderTzs, setMinOrderTzs] = React.useState("");
  const [taxExempt, setTaxExempt] = React.useState(false);
  const [freeShipping, setFreeShipping] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSubmitting(true);
    try {
      const default_discount_percent =
        discount === "" || discount === null ? null : Math.min(100, Math.max(0, Number(discount)));
      const minimum_order_tzs =
        minOrderTzs === "" || minOrderTzs === null ? null : Math.max(0, Number(minOrderTzs));

      await api.post("/api/v1/admin/addCustomerGroup", {
        name: name.trim(),
        description: description.trim() || null,
        default_discount_percent,
        minimum_order_tzs,
        tax_exempt: taxExempt,
        free_shipping: freeShipping,
      });
      toast.success("Group created");
      navigate("/customers/groups");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create group"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={classList("max-w-2xl space-y-6")}>
      <div className={classList("flex items-center gap-4")}>
        <Link
          to="/customers/groups"
          className={classList("admin-icon-btn shrink-0")}
        >
          <ArrowLeftIcon className={classList("w-5 h-5")} aria-hidden />
        </Link>
        <div>
          <h1 className={classList("admin-page-title")}>Add Customer Group</h1>
          <p className={classList("admin-page-subtitle")}>Give a set of customers their own prices</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={classList("space-y-6")}>
        <div
          className={classList(
            "admin-card p-5 space-y-4",
          )}
        >
          <h2
            className={classList(
              "admin-section-title",
            )}
          >
            Group details
          </h2>
          <div className={classList("space-y-4")}>
            <div>
              <label className={classList("admin-label")}>
                <span className={classList("text-red-400")}>*</span> Group name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                placeholder="e.g. Gold Members"
                className={classList(
                  "admin-input w-full",
                )}
              />
            </div>
            <div>
              <label className={classList("admin-label")}>
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe this customer group..."
                className={classList(
                  "admin-input w-full resize-none",
                )}
              />
            </div>
          </div>
        </div>

        <div
          className={classList(
            "admin-card p-5 space-y-4",
          )}
        >
          <h2
            className={classList(
              "admin-section-title",
            )}
          >
            Pricing and discounts
          </h2>
          <div className={classList("grid grid-cols-1 md:grid-cols-2 gap-4")}>
            <div>
              <label className={classList("admin-label")}>
                Discount (%)
              </label>
              <input
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                type="number"
                min={0}
                max={100}
                placeholder="0"
                className={classList(
                  "admin-input w-full",
                )}
              />
            </div>
            <div>
              <label className={classList("admin-label")}>
                Min. order (TZS)
              </label>
              <input
                value={minOrderTzs}
                onChange={(e) => setMinOrderTzs(e.target.value)}
                type="number"
                min={0}
                placeholder="0"
                className={classList(
                  "admin-input w-full",
                )}
              />
            </div>
            <label className={classList("flex items-center gap-2 cursor-pointer md:col-span-2")}>
              <input
                type="checkbox"
                checked={taxExempt}
                onChange={(e) => setTaxExempt(e.target.checked)}
                className="rounded border-zinc-600 text-brand focus:ring-brand"
              />
              <span className={classList("text-sm text-zinc-600 dark:text-zinc-300")}>Tax exempt</span>
            </label>
            <label className={classList("flex items-center gap-2 cursor-pointer md:col-span-2")}>
              <input
                type="checkbox"
                checked={freeShipping}
                onChange={(e) => setFreeShipping(e.target.checked)}
                className="rounded border-zinc-600 text-brand focus:ring-brand"
              />
              <span className={classList("text-sm text-zinc-600 dark:text-zinc-300")}>Free shipping</span>
            </label>
          </div>
        </div>

        <div className={classList("flex items-center gap-3 justify-end")}>
          <Link
            to="/customers/groups"
            className={classList(
              "admin-btn-outline",
            )}
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className={classList(
              "admin-btn-primary",
            )}
          >
            {submitting ? "Saving…" : "Create group"}
          </button>
        </div>
      </form>
    </div>
  );
}
