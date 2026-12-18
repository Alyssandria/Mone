import { MutationCache, QueryCache, QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import type { AppRouter } from "@mone/api";
import { useTRPCClient } from "./trpc";

const SESSION_KEY = ["session"];

// Cast because instanceof can't tell which router an error came from. This app only calls ours.
const apiErrorCode = (error: unknown) =>
  error instanceof TRPCClientError ? (error as TRPCClientError<AppRouter>).data?.code : undefined;

const isSignedOut = (error: unknown) => apiErrorCode(error) === "UNAUTHORIZED";

/** Forgets everything loaded for the owner, which brings up the sign-in screen. */
function forgetSession(queryClient: QueryClient) {
  queryClient.setQueryData(SESSION_KEY, null);
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] });
}

/** Any call refused for lack of a session (expired, or ended from another device) signs this browser out. */
export function createQueryClient(): QueryClient {
  const onError = (error: unknown) => {
    if (isSignedOut(error)) forgetSession(queryClient);
  };
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: { queries: { retry: (failures, error) => !isSignedOut(error) && failures < 2 } },
  });
  return queryClient;
}

/** The signed-in owner, or null when signed out. */
export function useSession() {
  const api = useTRPCClient();
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: () =>
      api.auth.me.query().catch((error: unknown) => {
        if (isSignedOut(error)) return null;
        throw error;
      }),
  });
}

export function useSessionActions() {
  const queryClient = useQueryClient();
  return {
    refresh: () => queryClient.invalidateQueries({ queryKey: SESSION_KEY }),
    forget: () => forgetSession(queryClient),
  };
}

/** What to tell the owner: the API's own message, or that it couldn't be reached. */
export function errorMessage(error: unknown): string {
  return error instanceof Error && apiErrorCode(error) ? error.message : "Can't reach Mone. Check that it's running, then try again.";
}
