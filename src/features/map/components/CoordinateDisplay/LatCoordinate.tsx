import { Box, Typography } from "@mui/material";
import { formatDigits } from "../../../../shared/i18n/formatters";
import { useLanguage } from "../../../../shared/i18n/LanguageContext";

const LatCoordinate = ({ coords }) => {
  const { language } = useLanguage();
  return (
    <>
      <Typography
        sx={{
          color: "text.secondary",
          fontSize: 10,
          fontWeight: "bold",
        }}
      >
        Lat
      </Typography>
      <Box>
        <Typography
          sx={{
            minWidth: "70px",
            color: "text.secondary",
            textAlign: "center",
            fontSize: "10px",
          }}
        >
          {coords ? formatDigits(coords.lat, language) : "-"}
        </Typography>
      </Box>
    </>
  );
};

export default LatCoordinate;
