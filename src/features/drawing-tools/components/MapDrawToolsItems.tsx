import DrawCircleControl from "./DrawCircleControl/DrawCircleControl";
import DrawLineControl from "./DrawLineControl/DrawLineControl";
import DrawMarkerControl from "./DrawMarkerControl/DrawMarkerControl";
import DrawPolygonControl from "./DrawPolygonControl/DrawPolygonControl";
import DrawRectangleControl from "./DrawRectangleControl/DrawRectangleControl";
import FreeDrawControl from "./FreeDrawControl/FreeDrawControl";
import IntersectionControl from "./IntersectionControl/IntersectionControl";

export default function MapDrawToolsItems() {
  return (
    <>
      <DrawMarkerControl />
      <DrawLineControl />
      <FreeDrawControl />
      <DrawRectangleControl />
      <DrawPolygonControl />
      <DrawCircleControl />
      <IntersectionControl />
    </>
  );
}
