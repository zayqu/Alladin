import React from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { SHOP_WEB_URL } from "../../constants/config";

const PAGE = `${SHOP_WEB_URL}/photo-engine.html`;
const PATIENCE = 45_000;

/**
 * Reads a photo on the phone itself, in a page nobody sees: the app's own engine is too slow for it.
 * `ref.read(dataUrl, box)` gives the numbers that describe the photo (shared/photo/engine.js).
 */
export default function PhotoReader({ ref }) {
  const web = React.useRef(null);
  const jobs = React.useRef(new Map());
  const lastId = React.useRef(0);
  const ready = React.useRef(false);
  const queue = React.useRef([]);
  const [attempt, setAttempt] = React.useState(0);

  const failAll = () => {
    ready.current = false;
    queue.current = [];
    jobs.current.forEach((job) => job.reject(new Error("Photo reader not available")));
    jobs.current.clear();
    setAttempt((n) => n + 1);
  };

  React.useImperativeHandle(ref, () => ({
    read: (dataUrl, box) => new Promise((resolve, reject) => {
      const id = ++lastId.current;
      const timer = setTimeout(() => {
        if (jobs.current.has(id)) failAll();
      }, PATIENCE);
      const done = (settle) => (value) => {
        clearTimeout(timer);
        jobs.current.delete(id);
        settle(value);
      };
      jobs.current.set(id, { resolve: done(resolve), reject: done(reject) });
      const script = `window.readAppPhoto(${id}, ${JSON.stringify(dataUrl)}, ${JSON.stringify(box)}); true;`;
      if (ready.current) web.current?.injectJavaScript(script);
      else queue.current.push(script);
    }),
  }), []);

  const onMessage = ({ nativeEvent }) => {
    const message = JSON.parse(nativeEvent.data);
    if (message.ready) {
      ready.current = true;
      queue.current.splice(0).forEach((script) => web.current?.injectJavaScript(script));
      return;
    }
    const job = jobs.current.get(message.id);
    if (message.error) job?.reject(new Error(message.error));
    else job?.resolve(Float32Array.from(message.code));
  };

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}>
      <WebView
        key={attempt}
        ref={web}
        source={{ uri: PAGE }}
        originWhitelist={["https://*"]}
        onMessage={onMessage}
        onError={() => jobs.current.size > 0 && failAll()}
        onHttpError={() => jobs.current.size > 0 && failAll()}
        onRenderProcessGone={failAll}
        onContentProcessDidTerminate={failAll}
      />
    </View>
  );
}
