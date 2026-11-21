import "server-only";
import { cache } from "react";
import { makeQueryClient } from "@/lib/query-client";

// One QueryClient per server request, shared by layouts and pages for prefetching.
export const getServerQueryClient = cache(makeQueryClient);
