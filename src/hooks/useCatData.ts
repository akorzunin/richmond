import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { catApi, getCatOfWeek, postApi, setCatOfWeek } from '../config';
import { auth } from '../lib/auth';
import { ResponseError } from '../client';
import { fetchOwnedCats } from './fetchOwnedCats';

export const catQueryKeys = {
    all: ['cats'] as const,
    ofWeek: ['cat-of-week'] as const,
    detail: (id: number) => ['cat', id] as const,
};

export const postQueryKeys = {
    all: ['posts'] as const,
};

export const catsQuery = (ownerId?: number) =>
    queryOptions({
        queryKey:
            ownerId === undefined ? catQueryKeys.all : ([...catQueryKeys.all, 'owner', ownerId] as const),
        queryFn: async ({ signal }) => {
            if (ownerId === undefined) return catApi.apiV1CatAllGet({}, { signal });
            return {
                cats: await fetchOwnedCats(ownerId, (params) => catApi.apiV1CatAllGet(params, { signal })),
            };
        },
    });

export const catOfWeekQuery = queryOptions({
    queryKey: catQueryKeys.ofWeek,
    queryFn: getCatOfWeek,
});

export const useSetCatOfWeek = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (catId: number) => {
            const authHeader = await auth.getAuthorizationHeader();
            if (!authHeader) throw new Error('Требуется авторизация');
            return setCatOfWeek(catId, authHeader.Authorization);
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: catQueryKeys.all }),
                queryClient.invalidateQueries({ queryKey: catQueryKeys.ofWeek }),
            ]);
        },
    });
};

export const catQuery = (id: number) =>
    queryOptions({
        queryKey: catQueryKeys.detail(id),
        queryFn: () => catApi.apiV1CatIdGet({ id }, { cache: 'no-store' }),
        retry: (count, error) =>
            !(error instanceof ResponseError && error.response.status === 404) && count < 2,
    });

export const postsQuery = queryOptions({
    queryKey: postQueryKeys.all,
    queryFn: () => postApi.apiV1PostAllGet({ limit: 100 }),
});
