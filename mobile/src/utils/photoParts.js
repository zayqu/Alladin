import { TurboModuleRegistry } from "react-native";
import { requireOptionalNativeModule } from "expo";

/**
 * Camera and hidden page are part of the installed app, not of an update sent over the internet.
 * Apps installed before 27 December 2026 do not have them: there, search by photo stays hidden.
 */
export const canSearchByPhoto = Boolean(requireOptionalNativeModule("ExponentImagePicker") && TurboModuleRegistry.get("RNCWebViewModule"));
