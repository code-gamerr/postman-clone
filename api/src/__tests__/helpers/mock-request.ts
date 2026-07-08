import type { Request } from "express";

export function mockRequest(overrides: Partial<Request> = {}): Request {
  return {
    header: (name: string) => {
      const headers = (overrides as { headers?: Record<string, string> }).headers ?? {};
      return headers[name.toLowerCase()] ?? "";
    },
    ip: "127.0.0.1",
    socket: { remoteAddress: "127.0.0.1" },
    ...overrides,
  } as Request;
}
