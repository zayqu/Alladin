import React from "react";
import { countryChoices } from "@shared/i18n/translate.js";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PhotoIcon, XMarkIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import { useToast } from "@/hooks/toast.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import AccountShell from "@/components/shop/AccountShell.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { smallPhoto } from "@shared/smallPhoto.js";
import { REQUESTS, newRequest, requestData, requestKey, requestProblems, serverProblems } from "@shared/requests.js";

const label = { color: "var(--text-secondary)" };

/** One field with its name above and what is wrong below. */
function Field({ name, title, hint, problems, children, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium" style={label}>{title}</label>
      {children}
      {problems[name] ? <p id={`${name}-error`} role="alert" className="mt-1.5 text-sm text-red-600 dark:text-red-400">{problems[name]}</p>
        : hint ? <p className="mt-1.5 text-sm" style={label}>{hint}</p> : null}
    </div>
  );
}

function Thumb({ file, onRemove }) {
  const url = React.useMemo(() => URL.createObjectURL(file), [file]);
  React.useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return (
    <span className="relative">
      <img src={url} alt="" className="h-20 w-20 rounded-lg bg-white object-cover" />
      <button type="button" onClick={onRemove} aria-label={REQUESTS.removePhoto} className="absolute -right-2 -top-2 rounded-full border p-1.5" style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}><XMarkIcon className="h-4 w-4" /></button>
    </span>
  );
}

/** "What does this cost?" A product page can bring its product along. */
export default function NewRequestPage() {
  usePageHead(REQUESTS.ask, { noindex: true });
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [params] = useSearchParams();
  const product = params.get("product") ?? undefined;
  const currency = useCurrencyStore((s) => s.getSelectedCurrency)()?.code;
  const [form, setForm] = React.useState(() => ({ ...newRequest(), what: params.get("name") ?? "", quantity: params.get("quantity") ?? "" }));
  const [files, setFiles] = React.useState([]);
  const [countries, setCountries] = React.useState([]);
  const [problems, setProblems] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  // The same key when it is sent again after a lost connection, so it arrives once.
  const [key] = React.useState(requestKey);
  const [tomorrow] = React.useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));

  React.useEffect(() => {
    api.get("/api/v1/getDeliveryOptions", { params: { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } })
      .then(({ data }) => {
        setCountries(data.countries);
        setForm((f) => (f.deliver_city ? f : { ...f, deliver_country: data.last?.shipping_country ?? data.country ?? f.deliver_country, deliver_city: data.last?.shipping_city ?? "" }));
      })
      .catch(() => {});
  }, []);

  const field = (name) => ({
    id: name, value: form[name], className: "store-input",
    onChange: (e) => { setForm((f) => ({ ...f, [name]: e.target.value })); setProblems((p) => ({ ...p, [name]: undefined })); },
    ...(problems[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error`, style: { borderColor: "#dc2626" } } : {}),
  });
  const show = (found) => {
    setProblems(found);
    window.setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus(), 0);
  };

  const send = async (e) => {
    e.preventDefault();
    const found = requestProblems(form);
    if (Object.keys(found).length) return show(found);
    setBusy(true);
    try {
      const small = await Promise.all(files.map((file) => smallPhoto(file)));
      const { data } = await api.post("/api/v1/customer/addQuoteRequest", requestData(form, { files: small, currency, product, key }), { headers: { "Content-Type": "multipart/form-data" }, timeout: 120_000 });
      showToast(REQUESTS.sent);
      navigate(`/account/requests/${data.id}`, { replace: true });
    } catch (error) {
      const said = serverProblems(error);
      show(said);
      showToast(said.quote ?? (Object.keys(said).length ? Object.values(said)[0] : REQUESTS.failed), "error");
      setBusy(false);
    }
  };

  return (
    <AccountShell title={REQUESTS.ask}>
      <form onSubmit={(e) => void send(e)} noValidate className="max-w-2xl space-y-6">
        <StorePanel>
          <Field name="what" title={REQUESTS.what} problems={problems}><input {...field("what")} maxLength={200} placeholder={REQUESTS.whatHint} /></Field>
          <Field name="details" title={REQUESTS.details} problems={problems}><textarea {...field("details")} rows={4} maxLength={2000} placeholder={REQUESTS.detailsHint} className="store-input resize-none" /></Field>
          <div>
            <p className="mb-1.5 text-sm font-medium" style={label}>{REQUESTS.photos}</p>
            <div className="flex flex-wrap gap-3">
              {files.map((file, n) => <Thumb key={`${file.name}-${file.lastModified}-${n}`} file={file} onRemove={() => setFiles((all) => all.filter((f) => f !== file))} />)}
              {files.length < 5 ? (
                <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-center text-xs focus-within:outline focus-within:outline-2" style={{ borderColor: "var(--border-strong, var(--border))" }}>
                  <PhotoIcon className="h-6 w-6" aria-hidden />{REQUESTS.addPhoto}
                  <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { const chosen = [...e.target.files]; e.target.value = ""; setFiles((all) => [...all, ...chosen].slice(0, 5)); setProblems((p) => ({ ...p, photos: undefined })); }} />
                </label>
              ) : null}
            </div>
            {problems.photos ? <p role="alert" className="mt-1.5 text-sm text-red-600 dark:text-red-400">{problems.photos}</p> : null}
          </div>
        </StorePanel>
        <StorePanel>
          <div className="grid grid-cols-2 gap-4">
            <Field name="quantity" title={REQUESTS.quantity} problems={problems}><input {...field("quantity")} inputMode="numeric" placeholder="200" /></Field>
            <Field name="unit" title={REQUESTS.unit} problems={problems}><input {...field("unit")} maxLength={24} /></Field>
          </div>
          <Field name="target_price" title={`${REQUESTS.target}${currency ? `, ${currency}` : ""}`} hint={REQUESTS.targetHint} problems={problems}><input {...field("target_price")} inputMode="decimal" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="deliver_country" title={REQUESTS.country} problems={problems}>
              <select {...field("deliver_country")} autoComplete="country-name"><option value="">Choose a country</option>{countryChoices(countries).map((c) => <option key={c.name} value={c.name}>{c.shown}</option>)}</select>
            </Field>
            <Field name="deliver_city" title={REQUESTS.city} problems={problems}><input {...field("deliver_city")} maxLength={128} autoComplete="address-level2" /></Field>
          </div>
          <Field name="needed_by" title={REQUESTS.needed} problems={problems}><input {...field("needed_by")} type="date" min={tomorrow} /></Field>
        </StorePanel>
        <p className="text-sm" style={label}>{REQUESTS.privacy}</p>
        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60 sm:w-auto sm:px-10">{busy ? REQUESTS.sending : REQUESTS.send}</button>
      </form>
    </AccountShell>
  );
}
