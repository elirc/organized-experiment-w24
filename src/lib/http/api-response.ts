/**
 * What this file does:
 * Normalizes JSON responses so routes return a consistent success/error envelope.
 * What calls it:
 * Every route handler uses these helpers.
 * What it calls:
 * It wraps NextResponse only.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Return ad hoc error shapes from each route and make the frontend branch on status plus random body structures.
 */

import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function failure(status: number, message: string, details?: unknown) {
  return NextResponse.json(
    {
      error: {
        message,
        details: details ?? null,
      },
    },
    { status },
  );
}

export function mapDomainError(error: unknown) {
  if (!(error instanceof Error)) {
    return failure(500, "Unexpected server error.");
  }

  if (error.message.startsWith("UNAUTHENTICATED:")) {
    return failure(401, "Actor could not be resolved for this request.");
  }

  if (error.message.startsWith("FORBIDDEN:")) {
    return failure(403, "You do not have permission to perform this action.");
  }

  if (error.message.startsWith("NOT_FOUND:")) {
    return failure(404, "Requested resource was not found.");
  }

  if (error.message.startsWith("CONFLICT:")) {
    return failure(409, "A config with that key already exists.");
  }

  if (error.message.startsWith("INVALID_STATE:")) {
    return failure(409, error.message.replace("INVALID_STATE:", ""));
  }

  return failure(500, error.message);
}
