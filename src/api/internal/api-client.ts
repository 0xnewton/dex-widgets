import { type AxiosRequestConfig } from "axios";
import { SwapApiController } from "./modules/swap";
import { BASE_API_URL } from "@lib/config";

class BaseApiClient {
  protected config: AxiosRequestConfig;

  constructor(baseUrl?: string) {
    this.config = {
      baseURL: baseUrl || BASE_API_URL,
      headers: {
        "Content-Type": "application/json",
      },
    };
  }
}

export class ApiClient extends BaseApiClient {
  readonly swap: SwapApiController;

  constructor(baseUrl?: string) {
    super(baseUrl);

    this.swap = new SwapApiController(this.config);
  }
}

export const apiClient = new ApiClient(BASE_API_URL);
