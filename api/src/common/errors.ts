export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "EXECUTION_BLOCKED_SSRF"
  | "SCRIPT_TIMEOUT"
  | "UPSTREAM_TIMEOUT"
  | "INTERNAL";

export type ApiErrorDetail = {
  field?: string;
  issue: string;
};

export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: ApiErrorDetail[];

  constructor(
    code: ApiErrorCode,
    message: string,
    status: number,
    details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export const httpStatusForCode: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  EXECUTION_BLOCKED_SSRF: 422,
  SCRIPT_TIMEOUT: 422,
  UPSTREAM_TIMEOUT: 504,
  INTERNAL: 500,
};

export function validationError(message: string, details?: ApiErrorDetail[]) {
  return new AppError("VALIDATION_ERROR", message, 400, details);
}

export function notFound(message = "Resource not found") {
  return new AppError("NOT_FOUND", message, 404);
}

export function internalError(message = "Internal server error") {
  return new AppError("INTERNAL", message, 500);
}
