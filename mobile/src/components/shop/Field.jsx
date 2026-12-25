import { Text, TextInput } from "../Text";
import { inputStyle } from "../../theme/ui";

/** Text box with its label above it. */
export default function Field({ label, colors, style, ...input }) {
  return (
    <>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 14, marginBottom: 6 }}>{label}</Text>
      <TextInput accessibilityLabel={label} style={[inputStyle(colors), style]} {...input} />
    </>
  );
}
