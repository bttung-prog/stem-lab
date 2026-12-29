"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export default function useClientMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
