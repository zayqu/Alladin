import React from "react";
import { Image, PanResponder, View, useWindowDimensions } from "react-native";
import { dragBox } from "@shared/photo/cropBox.js";
import { RADIUS } from "../../theme/ui";

const SHADE = "rgba(0,0,0,0.5)";
const REACH = 32;

/** Which part of the frame is under the finger: a corner when close to one, otherwise the whole frame. */
function gripAt(x, y, box, width, height) {
  const corners = { tl: [box.x, box.y], tr: [box.x + box.w, box.y], bl: [box.x, box.y + box.h], br: [box.x + box.w, box.y + box.h] };
  const near = Object.entries(corners)
    .map(([name, [cx, cy]]) => [name, Math.hypot(cx * width - x, cy * height - y)])
    .sort((a, b) => a[1] - b[1])[0];
  return near[1] <= REACH ? near[0] : "move";
}

/** The photo with a frame to drag around the product. */
export default function PhotoCrop({ photo, box, onChange, colors }) {
  const screen = useWindowDimensions();
  const scale = Math.min((screen.width - 32) / photo.width, (screen.height * 0.5) / photo.height);
  const width = photo.width * scale;
  const height = photo.height * scale;
  const now = React.useRef({});
  React.useEffect(() => { now.current = { box, onChange, width, height }; });

  const pan = React.useMemo(() => {
    let grip = "move";
    let first;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: ({ nativeEvent }) => {
        const n = now.current;
        first = n.box;
        grip = gripAt(nativeEvent.locationX, nativeEvent.locationY, n.box, n.width, n.height);
      },
      onPanResponderMove: (_, { dx, dy }) => {
        const n = now.current;
        n.onChange(dragBox(first, grip, dx / n.width, dy / n.height));
      },
    });
  }, []);

  const [left, top, w, h] = [box.x * width, box.y * height, box.w * width, box.h * height];
  const shade = (style, key) => <View key={key} style={[{ position: "absolute", backgroundColor: SHADE }, style]} />;

  return (
    <View style={{ alignItems: "center", backgroundColor: "#6b6b6b", borderRadius: RADIUS.md, overflow: "hidden" }}>
      <View {...pan.panHandlers} accessibilityLabel="Your photo with a frame. Drag the corners around the product." style={{ width, height }}>
        {/* Only the outside takes the touch, so its position is always measured from the photo. */}
        <View pointerEvents="none" style={{ width, height }}>
          <Image source={{ uri: photo.uri }} style={{ width, height }} />
          {shade({ left: 0, top: 0, right: 0, height: top }, "t")}
          {shade({ left: 0, top: top + h, right: 0, bottom: 0 }, "b")}
          {shade({ left: 0, top, width: left, height: h }, "l")}
          {shade({ left: left + w, top, right: 0, height: h }, "r")}
          <View style={{ position: "absolute", left, top, width: w, height: h, borderWidth: 2, borderColor: colors.accent }} />
          {[[left, top], [left + w, top], [left, top + h], [left + w, top + h]].map(([x, y], i) => (
            <View key={i} style={{ position: "absolute", left: x - 10, top: y - 10, width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: "#ffffff", backgroundColor: colors.accent }} />
          ))}
        </View>
      </View>
    </View>
  );
}
