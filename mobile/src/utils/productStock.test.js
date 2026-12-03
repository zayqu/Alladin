import { isInStock, isOutOfStock, stockQuantity } from "../../../shared/productStock.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(isOutOfStock({ stock_quantity: 0 }) === true);
assert(isOutOfStock({ stock_quantity: "0" }) === true);
assert(isOutOfStock({ stock_quantity: 5 }) === false);
assert(isOutOfStock({ stock_quantity: "12" }) === false);
assert(isOutOfStock({}) === false);

assert(isInStock({ stock_quantity: "3" }) === true);
assert(isInStock({ stock_quantity: 0 }) === false);
assert(stockQuantity({ stock_quantity: "7" }) === 7);

assert(stockQuantity("42") === 42);

console.log("productStock: ok");
