import React from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

function isObject(value) {
  return value !== null && typeof value === "object";
}

function createReactiveProxy(target, notify, proxyCache = new WeakMap()) {
  if (!isObject(target)) return target;
  if (proxyCache.has(target)) return proxyCache.get(target);

  const proxy = new Proxy(target, {
    get(currentTarget, key) {
      const value = Reflect.get(currentTarget, key);
      return isObject(value) ? createReactiveProxy(value, notify, proxyCache) : value;
    },
    set(currentTarget, key, value) {
      Reflect.set(currentTarget, key, value);
      notify();
      return true;
    },
    deleteProperty(currentTarget, key) {
      Reflect.deleteProperty(currentTarget, key);
      notify();
      return true;
    },
  });

  proxyCache.set(target, proxy);
  return proxy;
}

function useForceUpdate() {
  const [, setTick] = React.useState(0);
  return React.useCallback(() => {
    setTick((tick) => tick + 1);
  }, []);
}

export function ref(initialValue) {
  const forceUpdate = useForceUpdate();
  const valueRef = React.useRef(initialValue);
  const proxyCacheRef = React.useRef(new WeakMap());
  const holderRef = React.useRef();

  if (!holderRef.current) {
    holderRef.current = {
      get value() {
        const currentValue = valueRef.current;
        return isObject(currentValue)
          ? createReactiveProxy(currentValue, forceUpdate, proxyCacheRef.current)
          : currentValue;
      },
      set value(nextValue) {
        valueRef.current = nextValue;
        forceUpdate();
      },
    };
  }

  return holderRef.current;
}

export function reactive(initialValue) {
  const forceUpdate = useForceUpdate();
  const rawRef = React.useRef(initialValue);
  const proxyRef = React.useRef();

  if (!proxyRef.current) {
    proxyRef.current = createReactiveProxy(rawRef.current, forceUpdate);
  }

  return proxyRef.current;
}

export function computed(getter) {
  return {
    get value() {
      return getter();
    },
  };
}

export function onMounted(callback) {
  React.useEffect(() => callback(), []);
}

export function onBeforeUnmount(callback) {
  React.useEffect(() => callback, []);
}

export function watch(source, callback) {
  const firstRunRef = React.useRef(true);
  const value = source();

  React.useEffect(() => {
    if (firstRunRef.current) {
      firstRunRef.current = false;
      return;
    }

    return callback(value);
  }, [value]);
}

export function useRouter() {
  const navigate = useNavigate();

  return React.useMemo(
    () => ({
      push: (to) => navigate(to),
      replace: (to) => navigate(to, { replace: true }),
    }),
    [navigate]
  );
}

export function useRoute() {
  const location = useLocation();
  const params = useParams();

  return React.useMemo(
    () => ({
      path: location.pathname,
      params,
      query: new URLSearchParams(location.search),
      fullPath: `${location.pathname}${location.search}${location.hash}`,
    }),
    [location, params]
  );
}

export function classList(...inputs) {
  return inputs
    .flatMap((input) => {
      if (!input) return [];
      if (typeof input === "string") return [input];
      if (Array.isArray(input)) return input;
      if (typeof input === "object") {
        return Object.entries(input)
          .filter(([, enabled]) => Boolean(enabled))
          .map(([className]) => className);
      }
      return [];
    })
    .join(" ")
    .trim();
}

function parseStyleString(styleString) {
  if (!styleString) return {};

  return styleString
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((styles, part) => {
      const [property, ...rest] = part.split(":");
      if (!property || !rest.length) return styles;
      const camelProperty = property
        .trim()
        .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      styles[camelProperty] = rest.join(":").trim();
      return styles;
    }, {});
}

export function mergeStyles(staticStyle, dynamicStyle) {
  return {
    ...parseStyleString(staticStyle),
    ...(dynamicStyle || {}),
  };
}

export function renderDynamicComponent(Component, props = {}) {
  if (!Component) return null;
  return React.createElement(Component, props);
}
