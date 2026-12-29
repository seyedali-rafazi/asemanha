import CaptureAreaControl from "./CaptureAreaControl/CaptureAreaControl";
import DrawRulerControl from "./DrawRulerControl/DrawRulerControl";
import GoToControl from "./GoToControl/GoToControl";
import ImageOverlayControl from "./ImageOverlayControl/ImageOverlayControl";

export default function ExtraMapToolsItems() {
  return (
    <>
      <GoToControl />
      <DrawRulerControl />
      <ImageOverlayControl />
      <CaptureAreaControl />
    </>
  );
}
