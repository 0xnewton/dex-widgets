import { BASE_API_URL } from "@lib/config/constants";
import { useMemo } from "react";
import { ApiClient } from "@/api/internal";

export const useApiClient = () => {
  const apiClient = useMemo(() => new ApiClient(BASE_API_URL), []);

  return apiClient;
};
