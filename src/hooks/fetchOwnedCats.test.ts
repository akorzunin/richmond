import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchOwnedCats } from './fetchOwnedCats.ts';

test('finds cats on later pages and excludes cats owned by other users or nobody', async () => {
    const firstCat = { catId: 1, ownerId: 7 };
    const laterCat = { catId: 101, ownerId: 7 };
    const otherCats = Array.from({ length: 98 }, (_, index) => ({ catId: index + 2, ownerId: 8 }));
    const allCats = [firstCat, ...otherCats, { catId: 100 }, laterCat];
    const offsets: number[] = [];

    const cats = await fetchOwnedCats(7, async ({ limit, offset }) => {
        offsets.push(offset);
        const page = allCats.slice(offset, offset + limit);
        return { cats: page, total: page.length };
    });

    assert.deepEqual(offsets, [0, 100]);
    assert.deepEqual(cats, [firstCat, laterCat]);
});

test('returns an empty list when the user owns no cats', async () => {
    const cats = await fetchOwnedCats(7, async () => ({ cats: [{ catId: 1, ownerId: 8 }] }));

    assert.deepEqual(cats, []);
});
