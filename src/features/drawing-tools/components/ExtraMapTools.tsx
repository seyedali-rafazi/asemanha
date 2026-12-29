import { lazy } from "react";
import { Architecture } from "@mui/icons-material";
import ExpandableBox from "./ExpandableBox";

const ExtraMapToolsItems = lazy(() => import("./ExtraMapToolsItems"));

const ExtraMapTools = () => {
  return (
    <ExpandableBox
      id="tool"
      accordionText="TOOL"
      accordionIcon={
        <Architecture
          sx={{
            fontSize: 20,
            color: "text.secondary",
          }}
        />
      }
    >
      <ExtraMapToolsItems />
    </ExpandableBox>
  );
};

export default ExtraMapTools;
