import { lazy } from "react";
import CreateIcon from "@mui/icons-material/Create";
import ExpandableBox from "./ExpandableBox";

const MapDrawToolsItems = lazy(() => import("./MapDrawToolsItems"));

const MapDrawTools = () => {
  return (
    <ExpandableBox
      id="draw"
      accordionText="DRAW"
      accordionIcon={
        <CreateIcon
          sx={{
            fontSize: 20,
            color: "text.secondary",
          }}
        />
      }
    >
      <MapDrawToolsItems />
    </ExpandableBox>
  );
};

export default MapDrawTools;
