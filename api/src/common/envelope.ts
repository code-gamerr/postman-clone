import type { Response } from "express";

export type PaginationMeta = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type ApiSuccess<T> = {
  data: T;
  meta: { pagination?: PaginationMeta } | null;
  error: null;
};

export type ApiFailure = {
  data: null;
  meta: null;
  error: {
    code: string;
    message: string;
    details?: { field?: string; issue: string }[];
  };
};

export function sendSuccess<T>(
  res: Response,
  data: T,
  status = 200,
  meta: ApiSuccess<T>["meta"] = null,
) {
  const body: ApiSuccess<T> = { data, meta, error: null };
  return res.status(status).json(body);
}

export function sendList<T>(
  res: Response,
  data: T[],
  pagination: PaginationMeta,
  status = 200,
) {
  return sendSuccess(res, data, status, { pagination });
}
