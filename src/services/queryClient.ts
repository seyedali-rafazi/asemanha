import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./apiClient";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 1000, // 5 seconds
      gcTime: 10 * 60 * 1000, // 10 minutes cache retention
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (failureCount >= 3) return false;
        if (error instanceof ApiError) {
          // Do not retry 4xx client errors (except 408 timeout & 429 rate-limit).
          if (error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
            return false;
          }
        }
        return true;
      },
      retryDelay: (attemptIndex) => Math.min(1500 * Math.pow(2, attemptIndex), 10000),
    },
  },
});
