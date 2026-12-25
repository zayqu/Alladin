import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "./Text";

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("App crashed:", error);
  }

  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: "#fff" }}>
          <Text style={{ fontSize: 18, fontWeight: "700", marginBottom: 12 }}>Something went wrong</Text>
          <Text style={{ color: "#525252", marginBottom: 20, lineHeight: 20 }}>
            {String(this.state.error?.message ?? this.state.error)}
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ error: null })}
            style={{ backgroundColor: "#eaae36", padding: 14, borderRadius: 10, alignItems: "center" }}
          >
            <Text style={{ fontWeight: "700" }}>Try again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}
