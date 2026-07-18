"use client";

/**
 * What this file does:
 * Defines a small fetch wrapper that injects the active actor header and normalizes the API envelope.
 * What calls it:
 * React Query hooks and form mutations call this helper.
 * What it calls:
 * It uses the browser fetch API and shared route conventions.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Duplicate fetch boilerplate in every component and then forget one place needs the auth simulation header.
 */

export async function apiFetch<T>(
  input: string,
  options: RequestInit & { actorId: string },
): Promise<T> {
  const response = await fetch(input, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-demo-actor-id": options.actorId,
      ...(options.headers ?? {}),
    },
  });

  const payload = (await response.json()) as
    | { data: T }
    | { error: { message: string; details?: unknown } };

  if (!response.ok || "error" in payload) {
    throw new Error("error" in payload ? payload.error.message : "Request failed.");
  }

  return payload.data;
}
