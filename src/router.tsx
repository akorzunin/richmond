import { QueryClient } from '@tanstack/react-query';
import {
    createRootRouteWithContext,
    createRoute,
    createRouter,
    lazyRouteComponent,
    notFound,
} from '@tanstack/react-router';
import Layout from './app/layout';
import NotFound from './app/not-found';
import HomePage from './app/page';
import { catOfWeekQuery, catQuery, catsQuery } from './hooks/useCatData';

const root = createRootRouteWithContext<{ queryClient: QueryClient }>()({
    component: Layout,
    notFoundComponent: NotFound,
});

const routeTree = root.addChildren([
    createRoute({
        getParentRoute: () => root,
        path: '/',
        component: HomePage,
        loader: ({ context }) => {
            void context.queryClient.prefetchQuery(catOfWeekQuery);
        },
    }),
    createRoute({
        getParentRoute: () => root,
        path: '/cats',
        component: lazyRouteComponent(() => import('./app/cats/page')),
        loader: ({ context }) => {
            void context.queryClient.prefetchQuery(catsQuery());
        },
    }),
    createRoute({
        getParentRoute: () => root,
        path: '/cats/$id',
        component: lazyRouteComponent(() => import('./app/cats/[id]/page')),
        loader: ({ context, params }) => {
            const id = Number(params.id);
            if (!/^\d+$/.test(params.id) || !Number.isSafeInteger(id)) throw notFound();
            void context.queryClient.prefetchQuery(catQuery(id));
        },
        remountDeps: ({ params }) => params.id,
    }),
    createRoute({
        getParentRoute: () => root,
        path: '/my-cats',
        component: lazyRouteComponent(() => import('./app/my-cats/page')),
    }),
    createRoute({
        getParentRoute: () => root,
        path: '/new-cat',
        component: lazyRouteComponent(() => import('./app/new-cat/page')),
    }),
    createRoute({
        getParentRoute: () => root,
        path: '/facts',
        component: lazyRouteComponent(() => import('./app/facts/page')),
    }),
    createRoute({
        getParentRoute: () => root,
        path: '/neurocats',
        component: lazyRouteComponent(() => import('./app/neurocats/page')),
    }),
]);

export const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } },
});

export const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    scrollRestoration: true,
});

declare module '@tanstack/react-router' {
    interface Register {
        router: typeof router;
    }
}
