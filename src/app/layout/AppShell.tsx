import { Box } from "@mui/material";
import { Outlet, useLocation } from "react-router-dom";
import HomePage from "../../pages/HomePage";

export default function AppShell() {
  const location = useLocation();
  const isHome = location.pathname === "/";

  return (
    <Box sx={{ position: "relative", height: "100%", width: "100%" }}>
      {isHome && (
        <Box
          sx={{
            position: "absolute",
            inset: 0,
          }}
        >
          <HomePage mapActive={true} />
        </Box>
      )}

      <Box
        sx={{
          position: "relative",
          height: "100%",
          width: "100%",
          zIndex: isHome ? 0 : 1,
          bgcolor: isHome ? "transparent" : "background.default",
          overflow: isHome ? "hidden" : "auto",
          pointerEvents: isHome ? "none" : "auto",
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
