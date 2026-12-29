// src/components/ExpandableToolbar/components/DrawCircleControl/DrawCircleControl.jsx
import { Box } from "@mui/material";
import CircleButton from "./CircleButton";
import CircleDrawLogic from "./CircleDrawLogic";
import { useExclusiveTool } from "../../../map/context/MapToolContext";

const DrawCircleControl = () => {
  const [isCircleMode, setIsCircleMode] = useExclusiveTool("circle");

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <CircleButton
        isCircleMode={isCircleMode}
        setIsCircleMode={setIsCircleMode}
      />
      <CircleDrawLogic
        isCircleMode={isCircleMode}
        setIsCircleMode={setIsCircleMode}
      />
    </Box>
  );
};

export default DrawCircleControl;
