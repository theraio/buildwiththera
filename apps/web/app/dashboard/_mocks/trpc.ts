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

    // Like React Query's: resolves with the data, rejects with the error (after `onError`).
    async function mutateAsync(input: unknown) {
      setIsPending(true);
      try {
        const data = await handler(input);
        await options.onSuccess?.(data, input);
        return data;
      } catch (error) {
        await options.onError?.(error, input);
        throw error;
      } finally {
        setIsPending(false);
      }
    }

    return { mutate, mutateAsync, isPending };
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
  pageGet: vi.fn(),
  pageUpdate: vi.fn(),
  pageSetShared: vi.fn(),
  fileUrl: vi.fn(),
  accessList: vi.fn(),
  accessAdd: vi.fn(),
  accessRemove: vi.fn(),
  portalPages: vi.fn(),
  portalFileUrl: vi.fn(),
  taskList: vi.fn(),
  taskGet: vi.fn(),
  taskCreate: vi.fn(),
  taskUpdate: vi.fn(),
  taskMove: vi.fn(),
  taskDelete: vi.fn(),
  taskCommentList: vi.fn(),
  taskCommentCreate: vi.fn(),
  taskCommentDelete: vi.fn(),
  leadList: vi.fn(),
  leadGet: vi.fn(),
  leadUpdate: vi.fn(),
  leadConvert: vi.fn(),
  githubStats: vi.fn(),
  githubInstallationRepos: vi.fn(),
  githubLink: vi.fn(),
  githubUnlink: vi.fn(),
};

/** Clears every mock and gives each procedure a resolved default. */
export function resetTrpcMocks() {
  for (const mock of Object.values(trpcMocks)) mock.mockReset();
  trpcMocks.invalidate.mockResolvedValue(undefined);
  trpcMocks.clientList.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.clientGet.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.pageTree.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.pageGet.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.taskList.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.taskGet.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.taskCommentList.mockReturnValue({ data: [], isPending: false });
  trpcMocks.accessList.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.portalPages.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.leadList.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.leadGet.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.githubStats.mockReturnValue({ data: undefined, isPending: true });
  trpcMocks.githubInstallationRepos.mockReturnValue({
    data: undefined,
    isPending: true,
  });
}

/** The module `vi.mock("~/widgets/trpc/client")` swaps in. */
export const trpcModuleMock = {
  useInvalidate: () => trpcMocks.invalidate,
  createTrpcClient: () => ({
    file: { url: { query: (input: unknown) => trpcMocks.fileUrl(input) } },
    portal: {
      fileUrl: { query: (input: unknown) => trpcMocks.portalFileUrl(input) },
    },
  }),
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
    access: {
      list: { useQuery: (...args: unknown[]) => trpcMocks.accessList(...args) },
      add: {
        useMutation: createUseMutation((input) => trpcMocks.accessAdd(input)),
      },
      remove: {
        useMutation: createUseMutation((input) =>
          trpcMocks.accessRemove(input),
        ),
      },
    },
    portal: {
      pages: {
        useQuery: (...args: unknown[]) => trpcMocks.portalPages(...args),
      },
    },
    page: {
      tree: { useQuery: (...args: unknown[]) => trpcMocks.pageTree(...args) },
      get: { useQuery: (...args: unknown[]) => trpcMocks.pageGet(...args) },
      create: {
        useMutation: createUseMutation((input) => trpcMocks.pageCreate(input)),
      },
      update: {
        useMutation: createUseMutation((input) => trpcMocks.pageUpdate(input)),
      },
      setShared: {
        useMutation: createUseMutation((input) =>
          trpcMocks.pageSetShared(input),
        ),
      },
    },
    task: {
      list: { useQuery: (...args: unknown[]) => trpcMocks.taskList(...args) },
      get: { useQuery: (...args: unknown[]) => trpcMocks.taskGet(...args) },
      create: {
        useMutation: createUseMutation((input) => trpcMocks.taskCreate(input)),
      },
      update: {
        useMutation: createUseMutation((input) => trpcMocks.taskUpdate(input)),
      },
      move: {
        useMutation: createUseMutation((input) => trpcMocks.taskMove(input)),
      },
      delete: {
        useMutation: createUseMutation((input) => trpcMocks.taskDelete(input)),
      },
    },
    taskComment: {
      list: {
        useQuery: (...args: unknown[]) => trpcMocks.taskCommentList(...args),
      },
      create: {
        useMutation: createUseMutation((input) =>
          trpcMocks.taskCommentCreate(input),
        ),
      },
      delete: {
        useMutation: createUseMutation((input) =>
          trpcMocks.taskCommentDelete(input),
        ),
      },
    },
    lead: {
      list: { useQuery: (...args: unknown[]) => trpcMocks.leadList(...args) },
      get: { useQuery: (...args: unknown[]) => trpcMocks.leadGet(...args) },
      update: {
        useMutation: createUseMutation((input) => trpcMocks.leadUpdate(input)),
      },
      convert: {
        useMutation: createUseMutation((input) => trpcMocks.leadConvert(input)),
      },
    },
    github: {
      stats: {
        useQuery: (...args: unknown[]) => trpcMocks.githubStats(...args),
      },
      installationRepos: {
        useQuery: (...args: unknown[]) =>
          trpcMocks.githubInstallationRepos(...args),
      },
      link: {
        useMutation: createUseMutation((input) => trpcMocks.githubLink(input)),
      },
      unlink: {
        useMutation: createUseMutation((input) =>
          trpcMocks.githubUnlink(input),
        ),
      },
    },
  },
};

/** What a failed tRPC call looks like to the UI: the contract key as `message`. */
export function trpcError(message: string) {
  return Object.assign(new Error(message), { data: { fieldErrors: null } });
}
