/**
 * Collects every sentence the shop and the app can show, for shared/i18n.test.mjs.
 * A changing part becomes {0}, {1} ...; both sides of a choice (one piece, two pieces) become sentences of their own.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const { parse } = createRequire(join(root, "web/package.json"))("@babel/parser");
const CODE = /^[A-Z][a-z]+([A-Z][a-z]+)+$|\b(px-|py-|text-(sm|xs|base|lg|zinc|red|amber|emerald)|bg-|btn-|store-|rounded-|w-full|var\(|solid|rgba?\(|calc\(|ease|linear-gradient|sans-serif|DMSans)|https?:|^@|application\/|image\/|\(m(in|ax)-width|tabindex|readAppPhoto|^Bearer |^App crashed|^Invalid (catalog|product|category) resp|^A page came instead|^Photo reader not|^PayPal|Loading PayPal|^Tabs$|^Alladin,?$|^(Google Play|App Store|2 MB)$|^TZS \{?|^You already have PayPal|hero carousel above|wide banner at the top|sidebar promo|^Site-wide popup|promo strip above|\.(js|png|jpg|svg)\b|^\/|=>|must be used/;
const HOLE = "\u0000";

function files(folder) {
  return readdirSync(join(root, folder)).flatMap((name) => {
    const path = join(folder, name);
    if (["node_modules", "i18n", "countryCodes.js", "menuIcons.js", "design-tokens", "photo"].includes(name)) return [];
    if (statSync(join(root, path)).isDirectory()) return files(path);
    return /\.jsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

/** Everything an expression can say: a list of texts, with a hole for what is only known later. */
function says(node) {
  if (!node) return [""];
  switch (node.type) {
    case "StringLiteral": return [node.value];
    case "NumericLiteral": return [String(node.value)];
    case "NullLiteral": case "BooleanLiteral": return [""];
    case "TemplateLiteral": return node.quasis.reduce((all, q, i) => mix(all, [q.value.cooked, ...(i < node.expressions.length ? [says(node.expressions[i])] : [])]), [""]);
    case "ConditionalExpression": return [...says(node.consequent), ...says(node.alternate)];
    case "LogicalExpression": return node.operator === "&&" ? ["", ...says(node.right)] : [...says(node.left), ...says(node.right)];
    case "BinaryExpression": return node.operator === "+" && /"(StringLiteral|TemplateLiteral)"/.test(JSON.stringify([node.left, node.right], (k, v) => (k === "loc" ? undefined : v))) ? mix(says(node.left), [says(node.right)]) : [HOLE];
    case "JSXEmptyExpression": return [""];
    default: return [HOLE];
  }
}
function mix(all, parts) {
  let out = all;
  for (const part of parts) out = out.flatMap((a) => (Array.isArray(part) ? part : [part]).map((b) => a + b));
  return [...new Set(out)].slice(0, 64);
}

const jsxText = (value) => value.split("\n").map((line, i, all) => (i ? line.trimStart() : line)).map((line, i, all) => (i < all.length - 1 ? line.trimEnd() : line)).filter(Boolean).join(" ");
const SKIP_ATTRIBUTES = /^(className|class|style|key|id|name|type|to|href|src|d|fill|stroke\w*|viewBox|role|autoComplete|inputMode|rel|target|htmlFor|method|as|value|icon|edges|behavior|contentFit|keyboard\w*|returnKeyType|aria-(?!label$)[\w-]+|accessibilityRole|accessibilityLiveRegion|resizeMode|numberOfLines|pattern|accept|capture|loading|decoding|crossOrigin|transform|tone|size|variant|data-own|path|url|testID|animationType|presentation|component)$/;
const SKIP_KEYS = /^(type|key|name|code|icon|Icon|className|style|method|path|url|to|href|fontWeight|fontFamily|position|display|flex\w*|align\w*|justify\w*|overflow|textAlign|textDecoration\w*|textTransform|background\w*|border\w*|boxShadow|color|transition|transform|headers|weekday|month|day|year|hour|minute|dateStyle|timeStyle|role|gridTemplate\w*|scope|mimeType|behavior|block|channelId|sound|event|storage|animation|cursor|autoComplete|error|on|kind|field|screen|value|status)$/;
const SKIP_CALLS = /^(require|import|querySelector\w*|getElementById|addEventListener|removeEventListener|getItem|setItem|removeItem|matchMedia|startsWith|endsWith|includes|split|join|replace\w*|match|test|indexOf|navigate\w*|createElement|setAttribute|getAttribute|Intl\w*|DateTimeFormat|NumberFormat|toLocale\w*|get|post|put|delete|append|persist|create\w*|openURL|useMedia\w*|set|has|padStart|requireNativeModule|createContext|setNotification\w*|log|warn|dispatchEvent|classList|later)$/;

export function collect() {
  const found = new Map(JSON.parse(readFileSync(new URL("./server.json", import.meta.url), "utf8")).map((text) => [text, new Set(["api"])]));
  const add = (text, file) => {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!/\p{L}{2}/u.test(clean.replaceAll(HOLE, ""))) return;
    if (CODE.test(clean) || clean.split(" ").every((w) => /^[a-z0-9:[\]/.()%#,_!>&*-]*[-:[\]/][a-z0-9:[\]/.()%#,_!>&*-]*$|^(flex|grid|hidden|block|border|rounded|relative|absolute|fixed|truncate|uppercase|shrink|grow|transition|inline|group|underline|italic|sticky|overflow|\u0000)$/.test(w))) return;
    let n = 0;
    const key = clean.replaceAll(HOLE, () => `{${n++}}`);
    if (!found.has(key)) found.set(key, new Set());
    found.get(key).add(file);
  };
  /** Only text in the head of an object or a call may be code; what has a space or a capital is for people. */
  const human = (text) => /\s/.test(text.trim()) || /^[A-Z][a-z]/.test(text) || text.includes("…");
  for (const file of [...files("web/src"), ...files("mobile/src"), ...files("shared")]) {
    const tree = parse(readFileSync(join(root, file), "utf8"), { sourceType: "module", plugins: ["jsx"] });
    const visit = (node, code = false) => {
      if (!node || typeof node.type !== "string") return;
      if (node.type === "ImportDeclaration" || node.type === "ExportAllDeclaration") return;
      if (node.type === "JSXElement" || node.type === "JSXFragment") {
        const raw = node.openingElement?.attributes.some((a) => a.name?.name === "data-own");
        let run = [""];
        const flush = () => { if (!raw) run.forEach((text) => add(text, file)); run = [""]; };
        for (const child of node.children) {
          if (child.type === "JSXText") run = mix(run, [jsxText(child.value)]);
          else if (child.type === "JSXExpressionContainer" && !holds(child.expression)) run = mix(run, [says(child.expression)]);
          else { flush(); }
        }
        flush();
        node.openingElement?.attributes.forEach((a) => {
          if (a.type !== "JSXAttribute") return visit(a.argument, code);
          if (SKIP_ATTRIBUTES.test(a.name.name ?? "")) return a.value?.type === "JSXExpressionContainer" && /^(on|render)/.test(a.name.name) ? visit(a.value.expression) : undefined;
          return visit(a.value?.type === "JSXExpressionContainer" ? a.value.expression : a.value);
        });
        node.children.forEach((c) => c.type !== "JSXText" && visit(c.type === "JSXExpressionContainer" ? c.expression : c));
        return;
      }
      if (["StringLiteral", "TemplateLiteral", "ConditionalExpression", "BinaryExpression"].includes(node.type) && !code) says(node).filter((t) => human(t.replaceAll(HOLE, "x"))).forEach((t) => add(t, file));
      if (node.type === "StringLiteral") return;
      if (node.type === "BinaryExpression" && /[=<>]/.test(node.operator)) return;
      if (node.type === "ObjectProperty") return visit(node.value, SKIP_KEYS.test(node.key.name ?? node.key.value ?? ""));
      if (node.type === "CallExpression" || node.type === "NewExpression") {
        const name = node.callee.property?.name ?? node.callee.name ?? "";
        visit(node.callee, code);
        return node.arguments.forEach((a) => visit(a, a.type === "StringLiteral" || a.type === "TemplateLiteral" ? SKIP_CALLS.test(name) : false));
      }
      if (node.type === "MemberExpression") return visit(node.object, code);
      for (const [key, value] of Object.entries(node)) {
        if (["loc", "leadingComments", "trailingComments", "innerComments", "extra"].includes(key)) continue;
        if (Array.isArray(value)) value.forEach((v) => visit(v, code));
        else if (value && typeof value === "object") visit(value, code);
      }
    };
    /** Does the expression hold elements or a list? Then it is no part of the sentence around it. */
    const holds = (node) => {
      if (!node || typeof node !== "object") return false;
      if (node.type === "JSXElement" || node.type === "JSXFragment") return true;
      if (node.type === "ConditionalExpression") return holds(node.consequent) || holds(node.alternate);
      if (node.type === "LogicalExpression") return holds(node.right);
      if (node.type === "CallExpression") return ["map", "filter"].includes(node.callee.property?.name);
      return false;
    };
    visit(tree.program);
  }
  return found;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [text, where] of collect()) console.log(`${text}\t${[...where].join(" ")}`);
