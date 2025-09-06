import { BaseApiController } from "../../../base";
import {
  type QuoteRequest,
  type QuoteResponse,
  type SwapInstructionsRequest,
  type SwapInstructionsResponse,
} from "../models";

export class SwapApiController extends BaseApiController {
  private readonly pathPrefix = "/swaps";

  async getQuote(request: QuoteRequest): Promise<QuoteResponse> {
    /** @deprecated - use raw jup sdk instead */
    return this.post<QuoteResponse>({
      url: `${this.pathPrefix}/quote`,
      data: request,
    });
  }

  async getSwapInstructions(
    request: SwapInstructionsRequest
  ): Promise<SwapInstructionsResponse> {
    return this.post<SwapInstructionsResponse>({
      url: `${this.pathPrefix}/instructions`,
      data: request,
    });
  }
}
