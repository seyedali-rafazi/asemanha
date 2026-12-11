import { Box, IconButton, Tooltip, useTheme } from "@mui/material";
import PublicIcon from "@mui/icons-material/Public";
import LockIcon from "@mui/icons-material/Lock";
import { useGlobeProjection } from "../../../../../hooks/useGlobeProjection";

const GlobeControl = () => {
  const theme = useTheme();
  const {
    isAuthenticated,
    isGlobeActive: isGlobe,
    tooltip: tooltipTitle,
    toggleGlobe: handleToggleGlobe,
  } = useGlobeProjection();

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Tooltip title={tooltipTitle} placement="left" arrow>
        <IconButton
          onClick={handleToggleGlobe}
          aria-label={tooltipTitle}
          sx={{
            position: "relative",
            width: 36,
            height: 36,
            borderRadius: "8px",
            backgroundColor: isGlobe ? theme.palette.primary.main : "transparent",
            color: isGlobe ? "white" : theme.palette.text.secondary,
            opacity: isAuthenticated ? 1 : 0.72,
            "&:hover": {
              backgroundColor: `${theme.palette.primary.main} !important`,
              color: "white",
              opacity: 1,
            },
            boxShadow: 1,
          }}
        >
          <PublicIcon fontSize="small" />
          {!isAuthenticated && (
            <LockIcon
              sx={{
                position: "absolute",
                right: 3,
                bottom: 3,
                fontSize: 11,
                color: theme.palette.warning.light,
                bgcolor: "rgba(15, 17, 19, 0.85)",
                borderRadius: "50%",
                p: "1px",
              }}
            />
          )}
        </IconButton>
      </Tooltip>
    </Box>
  );
};

export default GlobeControl;
