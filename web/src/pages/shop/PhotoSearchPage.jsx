import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
import api from "@/api/http.js";
import CantFind from "@/components/shop/CantFind.jsx";
import PhotoCrop from "@/components/shop/PhotoCrop.jsx";
import ProductCard from "@/components/shop/ProductCard.jsx";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { usePhotoSearchStore } from "@/stores/photoSearchStore.js";
import { asList } from "@/utils/apiList.js";
import { loadImage, readPhoto } from "@shared/photo/browser.js";
import { FIRST_BOX } from "@shared/photo/cropBox.js";
import { rankProducts } from "@shared/photo/engine.js";
import { PHOTO_SEARCH } from "@shared/storefrontLabels.js";

/** Search by photo: frame the product, then see what looks like it. The photo never leaves this device. */
export default function PhotoSearchPage() {
  usePageHead(PHOTO_SEARCH.pageTitle, { noindex: true });
  const photo = usePhotoSearchStore((s) => s.photo);
  // A new photo starts from the beginning.
  return <PhotoSearch key={photo?.url ?? "none"} url={photo?.url} />;
}

function PhotoSearch({ url }) {
  const openDialog = usePhotoSearchStore((s) => s.openDialog);
  const currencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  // choose → adjust → searching → done, or failed
  const [stage, setStage] = React.useState(url ? "adjust" : "choose");
  const [image, setImage] = React.useState(null);
  const [badFile, setBadFile] = React.useState(false);
  const [box, setBox] = React.useState(FIRST_BOX);
  const [found, setFound] = React.useState([]);
  const [products, setProducts] = React.useState([]);
  const search = React.useRef(0);

  React.useEffect(() => {
    if (!url) return;
    let current = true;
    loadImage(url).then((i) => current && setImage(i)).catch(() => current && setBadFile(true));
    return () => { current = false; };
  }, [url]);

  const loadProducts = React.useCallback(async (ids) => {
    if (ids.length === 0) return [];
    const { data } = await api.get("/api/v1/getProductsPublic", { params: { ids: ids.join(","), per_page: ids.length, currency_id: currencyId } });
    return asList(data.products).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  }, [currencyId]);

  const run = async () => {
    const mine = ++search.current;
    setStage("searching");
    window.scrollTo(0, 0);
    try {
      const [{ data }, code] = await Promise.all([api.get("/api/v1/getPhotoCodesPublic"), readPhoto(image, box)]);
      if (data.photos.length === 0) throw new Error("No product photos to compare with");
      const ranked = await rankProducts(code, data.photos, { stopped: () => mine !== search.current });
      if (!ranked) return;
      const ids = ranked.map((r) => r.id);
      const rows = await loadProducts(ids);
      if (mine !== search.current) return;
      setFound(ids);
      setProducts(rows);
      setStage("done");
    } catch {
      if (mine === search.current) setStage("failed");
    }
  };
  const stop = () => {
    search.current += 1;
    setStage("adjust");
  };

  // Prices follow the currency chosen in the header.
  const shownCurrency = React.useRef(currencyId);
  React.useEffect(() => {
    if (shownCurrency.current === currencyId) return;
    shownCurrency.current = currencyId;
    let current = true;
    loadProducts(found).then((rows) => current && setProducts(rows)).catch(() => {});
    return () => { current = false; };
  }, [currencyId, found, loadProducts]);

  if (stage === "choose" || badFile) {
    return (
      <div className="mx-auto max-w-lg py-6">
        <h1 className="store-page-title">{PHOTO_SEARCH.title}</h1>
        {badFile
          ? <p role="alert" className="mt-3 font-semibold text-red-700 dark:text-red-400">{PHOTO_SEARCH.badFile}</p>
          : <p className="mt-2" style={{ color: "var(--text-secondary)" }}>{PHOTO_SEARCH.tip}</p>}
        <button type="button" onClick={openDialog} className="btn-primary mt-5 w-full">{badFile ? PHOTO_SEARCH.another : "Choose a photo"}</button>
      </div>
    );
  }

  if (stage === "adjust") {
    return (
      <div className="mx-auto max-w-lg">
        <h1 className="store-page-title mb-3">{PHOTO_SEARCH.adjustTitle}</h1>
        <PhotoCrop url={url} box={box} onChange={setBox} />
        <p className="mt-3" style={{ color: "var(--text-secondary)" }}>{PHOTO_SEARCH.adjustTip}</p>
        <button type="button" disabled={!image} onClick={() => void run()} className="btn-primary mt-4 w-full disabled:opacity-50">{PHOTO_SEARCH.search}</button>
        <button type="button" onClick={openDialog} className="btn-outline mt-3 w-full">{PHOTO_SEARCH.another}</button>
      </div>
    );
  }

  const text = {
    searching: [PHOTO_SEARCH.searching, PHOTO_SEARCH.searchingNote],
    failed: ["Your photo", PHOTO_SEARCH.failed],
    done: products.length ? [PHOTO_SEARCH.found, PHOTO_SEARCH.foundCount(products.length)] : [PHOTO_SEARCH.none, PHOTO_SEARCH.noneNote],
  }[stage];

  return (
    <div>
      <div className="flex items-center gap-3">
        <CroppedPhoto image={image} box={box} />
        <div role="status" className="min-w-0 flex-1">
          <h1 className="store-section-title">{text[0]}</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{text[1]}</p>
        </div>
        {stage === "searching" ? <button type="button" onClick={stop} className="btn-outline shrink-0">{PHOTO_SEARCH.cancel}</button> : null}
        {stage === "done" && products.length ? <button type="button" onClick={() => setStage("adjust")} className="btn-outline shrink-0">{PHOTO_SEARCH.edit}</button> : null}
      </div>

      {stage === "searching" ? <div className="photo-progress mt-5" aria-hidden /> : null}

      {stage === "done" && products.length ? (
        <>
          <p className="my-4 text-sm" style={{ color: "var(--text-secondary)" }}>{PHOTO_SEARCH.foundNote}</p>
          <div className="product-listing-grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </>
      ) : null}

      {stage === "failed" || (stage === "done" && !products.length) ? (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          {stage === "failed" ? <button type="button" onClick={() => void run()} className="btn-primary">{PHOTO_SEARCH.retry}</button> : null}
          <button type="button" onClick={openDialog} className="btn-outline">{PHOTO_SEARCH.another}</button>
          {stage === "done" ? <button type="button" onClick={() => setStage("adjust")} className="btn-soft">{PHOTO_SEARCH.edit}</button> : null}
        </div>
      ) : null}

      {stage !== "searching" ? <div className="mt-10"><CantFind /></div> : null}
    </div>
  );
}

/** A small picture of the framed part. */
function CroppedPhoto({ image, box }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!image || !ref.current) return;
    const [w, h] = [image.naturalWidth * box.w, image.naturalHeight * box.h];
    const scale = 128 / Math.max(w, h);
    const context = ref.current.getContext("2d");
    context.clearRect(0, 0, 128, 128);
    context.drawImage(image, image.naturalWidth * box.x, image.naturalHeight * box.y, w, h, (128 - w * scale) / 2, (128 - h * scale) / 2, w * scale, h * scale);
  }, [image, box]);
  return <canvas ref={ref} width={128} height={128} role="img" aria-label="Your photo" className="h-16 w-16 shrink-0 rounded-lg bg-white" />;
}
