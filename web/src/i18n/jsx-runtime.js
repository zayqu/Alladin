import { Fragment, jsx as make, jsxs as makeMany } from "react/jsx-runtime";
import { translateProps } from "@shared/i18n/translate.js";

/** Every element of the shop is made here, so its text is drawn in the customer's language (see shared/i18n/translate.js). */
export const jsx = (type, props, key) => make(type, translateProps(props), key);
export const jsxs = (type, props, key) => makeMany(type, translateProps(props), key);
export { Fragment };
