"use client";

import { useSearchParams } from "next/navigation";

export function useActorId() {
  const searchParams = useSearchParams();
  return searchParams.get("asActorId") ?? "actor-admin";
}
