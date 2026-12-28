import { View } from "react-native";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { screenSubtitleStyle, screenTitleStyle } from "../../theme/ui";

export default function ScreenHeader({ title, subtitle, rightSlot }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingBottom: 10,
        paddingTop: 12,
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={screenTitleStyle(colors)}>{title}</Text>
        {subtitle ? <Text style={screenSubtitleStyle(colors)}>{subtitle}</Text> : null}
      </View>
      {rightSlot ?? null}
    </View>
  );
}
