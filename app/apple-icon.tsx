import { ImageResponse } from "next/og";
import { HeartIcon } from "./icon";

// Home-screen icon for iOS. iOS rounds the corners itself, so the square stays square.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<HeartIcon px={size.width} rounded={false} />, size);
}
