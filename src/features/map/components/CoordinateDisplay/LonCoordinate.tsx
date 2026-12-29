import { Box, Typography } from "@mui/material";
import { formatDigits } from "../../../../shared/i18n/formatters";
import { useLanguage } from "../../../../shared/i18n/LanguageContext";

const LonCoordinate = ({ coords }) => {
  const { language } = useLanguage();
  return (
    <>
      <Box>
        <Typography
          sx={{
            minWidth: "70px",
            color: "text.secondary",
            textAlign: "center",
            fontSize: "10px",
          }}
        >
          {coords ? formatDigits(coords.lng, language) : "-"}
        </Typography>
      </Box>
      <Typography
        sx={{
          color: "text.secondary",
          fontSize: 10,
          fontWeight: "bold",
        }}
      >
        Lon
      </Typography>
    </>
  );
};

export default LonCoordinate;
