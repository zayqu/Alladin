import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { classList } from "@/hooks/vueCompat";

export default function EditGroupPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const groupId = Number(id);

  const [loading, setLoading] = React.useState(true);
  const [members, setMembers] = React.useState(0);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [discount, setDiscount] = React.useState("");
  const [minOrderTzs, setMinOrderTzs] = React.useState("");
  const [taxExempt, setTaxExempt] = React.useState(false);
  const [freeShipping, setFreeShipping] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!Number.isFinite(groupId)) {
        toast.error("Invalid group");
        navigate("/customers/groups");
        return;
      }
      setLoading(true);
      try {
        const { data } = await api.get(`/api/v1/admin/getCustomerGroup/${groupId}`);
        const g = data.group;
        if (cancelled || !g) return;
        setName(g.name ?? "");
        setDescription(g.description ?? "");
        setDiscount(g.default_discount_percent != null ? String(g.default_discount_percent) : "");
        setMinOrderTzs(g.minimum_order_tzs != null ? String(g.minimum_order_tzs) : "");
        setTaxExempt(Boolean(g.tax_exempt));
        setFreeShipping(Boolean(g.free_shipping));
        setMembers(Number(g.users_count ?? 0));
      } catch (e) {
        if (!cancelled) {
          toast.error(formatApiErrorMessage(e, "Could not load group"));
          navigate("/customers/groups");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [groupId, navigate]);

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

      await api.put(`/api/v1/admin/updateCustomerGroup/${groupId}`, {
        name: name.trim(),
        description: description.trim() || null,
        default_discount_percent,
        minimum_order_tzs,
        tax_exempt: taxExempt,
        free_shipping: freeShipping,
      });
      toast.success("Group updated");
      navigate("/customers/groups");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not update group"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={classList("p-6 max-w-2xl")}>
        <p className="text-sm text-zinc-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className={classList("p-6 max-w-2xl space-y-6")}>
      <div className={classList("flex items-center gap-4")}>
        <Link
          to="/customers/groups"
          className={classList("p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors")}
        >
          <ArrowLeftIcon className={classList("w-4 h-4 text-zinc-500 dark:text-zinc-400")} aria-hidden />
        </Link>
        <div>
          <h1 className={classList("text-2xl font-bold text-zinc-900 dark:text-zinc-100")}>Edit Customer Group</h1>
          <p className={classList("text-sm text-zinc-500 dark:text-zinc-400 mt-1")}>
            Update group settings and pricing rules
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={classList("space-y-6")}>
        <div
          className={classList(
            "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4",
          )}
        >
          <h2
            className={classList(
              "text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800",
            )}
          >
            Group details
          </h2>
          <div className={classList("space-y-4")}>
            <div>
              <label className={classList("block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5")}>
                <span className={classList("text-red-400")}>*</span> Group name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                className={classList(
                  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors",
                )}
              />
            </div>
            <div>
              <label className={classList("block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5")}>
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className={classList(
                  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors resize-none",
                )}
              />
            </div>
          </div>
        </div>

        <div
          className={classList(
            "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4",
          )}
        >
          <h2
            className={classList(
              "text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800",
            )}
          >
            Pricing and discounts
          </h2>
          <div className={classList("grid grid-cols-1 md:grid-cols-2 gap-4")}>
            <div>
              <label className={classList("block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5")}>
                Discount (%)
              </label>
              <input
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                type="number"
                min={0}
                max={100}
                className={classList(
                  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors",
                )}
              />
            </div>
            <div>
              <label className={classList("block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5")}>
                Min. order (TZS)
              </label>
              <input
                value={minOrderTzs}
                onChange={(e) => setMinOrderTzs(e.target.value)}
                type="number"
                min={0}
                className={classList(
                  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors",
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

        <div
          className={classList(
            "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6",
          )}
        >
          <h2
            className={classList(
              "text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800 mb-4",
            )}
          >
            Group stats
          </h2>
          <div className={classList("grid grid-cols-1 gap-4")}>
            <div className={classList("bg-zinc-100 dark:bg-zinc-800 rounded-lg p-3 text-center")}>
              <p className={classList("text-xs text-zinc-500")}>Members</p>
              <p className={classList("text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-1")}>{members}</p>
            </div>
          </div>
        </div>

        <div className={classList("flex items-center gap-3 justify-end")}>
          <Link
            to="/customers/groups"
            className={classList(
              "px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors",
            )}
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className={classList(
              "admin-btn-primary text-sm transition-colors disabled:opacity-60",
            )}
          >
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
