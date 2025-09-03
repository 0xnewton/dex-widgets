export interface BaseApiResponse<T> {
  data: T
  message: string
  code: number
}
