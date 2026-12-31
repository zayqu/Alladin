import { Fragment, jsxDEV as make } from "react/jsx-dev-runtime";
import { translateProps } from "@shared/i18n/translate.js";

/** The same as jsx-runtime.js, while developing. */
export const jsxDEV = (type, props, ...rest) => make(type, translateProps(props), ...rest);
export { Fragment };
