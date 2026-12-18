import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { RouterProvider } from '@tanstack/react-router';
import Toaster from '@/components/ui/sonner';
import { router, queryClient } from './router';
import { InternalApiCatCatResponseFromJSON } from './client/models';
import { catQueryKeys } from './hooks/useCatData';
import './app/globals.css';

// The server already fetched this public cat.
const initialCat = document.getElementById('initial-cat');
if (initialCat) {
    const cat = InternalApiCatCatResponseFromJSON(JSON.parse(initialCat.textContent));
    if (cat.catId != null) queryClient.setQueryData(catQueryKeys.detail(cat.catId), cat);
    initialCat.remove();
}

// Static preview tags are for crawlers. React owns the head for SPA navigation.
document.head
    .querySelectorAll('[data-home-preview], [data-cat-preview]')
    .forEach((element) => element.remove());

createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster />
        <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(console.error);
}
