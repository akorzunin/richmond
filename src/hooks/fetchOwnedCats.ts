import type { InternalApiCatCatResponse, InternalApiCatListCatsResponse } from '@/client/models';

export async function fetchOwnedCats(
    ownerId: number,
    fetchPage: (params: { limit: number; offset: number }) => Promise<InternalApiCatListCatsResponse>,
) {
    const ownedCats: InternalApiCatCatResponse[] = [];
    const limit = 100;

    // No owner filter: scan every page. Filter server-side if the catalog grows.
    for (let offset = 0; ; offset += limit) {
        const { cats = [] } = await fetchPage({ limit, offset });
        ownedCats.push(...cats.filter((cat) => cat.ownerId === ownerId));

        // The API's `total` counts only the current page.
        if (cats.length < limit) return ownedCats;
    }
}
