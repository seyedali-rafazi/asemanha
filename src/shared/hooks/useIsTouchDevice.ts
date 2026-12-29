import { useState, useEffect } from "react";

const useIsTouchDevice = () => {
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const legacyNav = navigator as Navigator & { msMaxTouchPoints?: number };
      setIsTouchDevice(
        "ontouchstart" in window ||
          navigator.maxTouchPoints > 0 ||
          (legacyNav.msMaxTouchPoints ?? 0) > 0
      );
    };

    checkTouch();
  }, []);

  return isTouchDevice;
};

export default useIsTouchDevice;
