import { useCurrencyStore } from "@/stores/currencyStore.js";
import { formatProductPrice, convertProductAmount } from "@/utils/formatProductPrice.js";

export function ProductPrice({ product, className = "", showSale = true }) {
  // Drawn again when the currencies arrive or the customer picks another one.
  useCurrencyStore((s) => s.getSelectedCurrency());
  const currencyCode = product?.currency_code ?? "TZS";
  const selling = formatProductPrice(product?.price, currencyCode);
  const originalCurrency = product?.original_price_currency || currencyCode;
  const hasOriginal =
    showSale &&
    product?.original_price != null &&
    Number(product.original_price) > 0 &&
    convertProductAmount(product.original_price, originalCurrency) >
      convertProductAmount(product.price, currencyCode);

  if (!hasOriginal) {
    return <span className={className}>{selling}</span>;
  }

  return (
    <span className={className}>
      <span className="line-through opacity-60 text-sm font-normal mr-2">
        {formatProductPrice(product.original_price, originalCurrency)}
      </span>
      {selling}
    </span>
  );
}
