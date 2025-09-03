import { getFreshToken } from "@lib/auth-host/auth-token-registry";
import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";

type RequestOpts = {
  isAuthenticated?: boolean;
  headers?: Record<string, string>;
};

export class BaseApiController {
  protected config: AxiosRequestConfig;
  private axios: AxiosInstance;

  constructor(config: AxiosRequestConfig) {
    this.config = config;
    this.axios = axios.create(this.config);
  }

  protected async get<T>({
    url,
    queryParams,
    opts,
  }: {
    url: string;
    queryParams?: unknown;
    opts?: RequestOpts;
  }): Promise<T> {
    const cfg = await this.buildConfig(opts, queryParams);
    const res = await this.axios.get<T>(url, cfg);
    return res.data;
  }

  protected async post<T>({
    url,
    data,
    queryParams,
    opts,
  }: {
    url: string;
    data?: unknown;
    queryParams?: unknown;
    opts?: RequestOpts;
  }): Promise<T> {
    const cfg = await this.buildConfig(opts, queryParams);
    console.log(cfg, url);
    const res = await this.axios.post<T>(url, data, cfg);
    return res.data;
  }

  protected async put<T>({
    url,
    data,
    queryParams,
    opts,
  }: {
    url: string;
    data?: unknown;
    queryParams?: unknown;
    opts?: RequestOpts;
  }): Promise<T> {
    const cfg = await this.buildConfig(opts, queryParams);
    const res = await this.axios.put<T>(url, data, cfg);
    return res.data;
  }

  protected async patch<T>({
    url,
    data,
    queryParams,
    opts,
  }: {
    url: string;
    data: unknown;
    queryParams?: unknown;
    opts?: RequestOpts;
  }): Promise<T> {
    const cfg = await this.buildConfig(opts, queryParams);
    const res = await this.axios.patch<T>(url, data, cfg);
    return res.data;
  }

  protected async delete<T>({
    url,
    queryParams,
    opts,
  }: {
    url: string;
    queryParams?: unknown;
    opts?: RequestOpts;
  }): Promise<T> {
    const cfg = await this.buildConfig(opts, queryParams);
    const res = await this.axios.delete<T>(url, cfg);
    return res.data;
  }

  private async buildConfig(opts?: RequestOpts, queryParams?: unknown) {
    const isAuthenticated: boolean = opts?.isAuthenticated ?? false;
    let authHeader: Record<string, string> = {};

    if (isAuthenticated) {
      const token = await getFreshToken();
      if (token) {
        authHeader = { Authorization: `Bearer ${token}` };
      } else {
        // fail fast with a descriptive error
        throw new Error("Auth required but no token provider/token available");
      }
    }

    return {
      ...this.config,
      headers: {
        ...(this.config.headers ?? {}),
        ...(opts?.headers ?? {}),
        ...authHeader,
      },
      ...(queryParams ? { params: queryParams } : {}),
    } as AxiosRequestConfig;
  }
}
