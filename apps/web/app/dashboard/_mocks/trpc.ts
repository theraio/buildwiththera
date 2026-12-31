import { useState } from "react";
import { vi } from "vitest";

interface MutationOptions {
  onSuccess?: (data: unknown, input: unknown) => unknown;
  onError?: (error: unknown, input: unknown) => unknown;
}

/**
 * Builds a stand-in for a tRPC mutation hook: `mutate` calls `handler`, then the hook's
 * `onSuccess`/`onError`, and `isPending` tracks the call, like React Query's.
 */
function createUseMutation(handler: (input: unknown) => Promise<unknown>) {
  return (options: MutationOptions = {}) => {
    const [isPending, setIsPending] = useState(false);

    function mutate(input: unknown) {
      setIsPending(true);
      handler(input)
        .then(
          (data) => options.onSuccess?.(data, input),
          (error) => options.onError?.(error, input),
        )
        .finally(() => setIsPending(false));
    }

    return { mutate, isPending };
  };
}

/** Handlers and query results each spec sets; reset them in `beforeEach` with `resetTrpcMocks`. */
export const trpcMocks = {
  invalidate: vi.fn(),
  clientList: vi.fn(),
  clientGet: vi.fn(),
  pageTree: vi.fn(),
  clientCreate: vi.fn(),
  clientUpdate: vi.fn(),
  clientDelete: vi.fn(),
  pageCreate: vi.fn(),
};

/** Clears every mock and gives each procedure a resolved default. */
export function resetTrpcMocks() {
  for (const mock of Object.values(trpcMocks)) mock.mockReset();
  trpcMocks.invalidate.mockResolvedValue(undefined);
  trpcMocks.clientList.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.clientGet.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.pageTree.mockReturnValue({ data: undefined, isPending: true });
}

/** The module `vi.mock("~/widgets/trpc/client")` swaps in. */
export const trpcModuleMock = {
  useInvalidate: () => trpcMocks.invalidate,
  trpc: {
    client: {
      list: { useQuery: (...args: unknown[]) => trpcMocks.clientList(...args) },
      get: { useQuery: (...args: unknown[]) => trpcMocks.clientGet(...args) },
      create: {
        useMutation: createUseMutation((input) =>
          trpcMocks.clientCreate(input),
        ),
      },
      update: {
        useMutation: createUseMutation((input) =>
          trpcMocks.clientUpdate(input),
        ),
      },
      delete: {
        useMutation: createUseMutation((input) =>
          trpcMocks.clientDelete(input),
        ),
      },
    },
    page: {
      tree: { useQuery: (...args: unknown[]) => trpcMocks.pageTree(...args) },
      create: {
        useMutation: createUseMutation((input) => trpcMocks.pageCreate(input)),
      },
    },
  },
};

/** What a failed tRPC call looks like to the UI: the contract key as `message`. */
export function trpcError(message: string) {
  return Object.assign(new Error(message), { data: { fieldErrors: null } });
}
