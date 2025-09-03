import { BaseApiController } from "../../../base";
import { type QuoteRequest, type QuoteResponse } from "../models";

export class SwapApiController extends BaseApiController {
  private readonly pathPrefix = "/swaps";

  async getQuote(request: QuoteRequest): Promise<QuoteResponse> {
    return this.post<QuoteResponse>({
      url: `${this.pathPrefix}/quote`,
      data: request,
    });
  }
}
