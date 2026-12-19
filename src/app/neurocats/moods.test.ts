import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { catPhotos, moods } from './moods.ts';

test('mood selection has a distinct preview for each preset', () => {
    assert.equal(new Set(moods.map((mood) => mood.id)).size, 7);
    for (const { id } of moods) {
        assert.ok(existsSync(new URL(`../../../public/neurocats/${id}.webp`, import.meta.url)), id);
    }
});

test('only photos with a stored key can be submitted, in gallery order', () => {
    assert.deepEqual(
        catPhotos([
            { name: 'Ричмонд', titlePhoto: { key: 'cover' }, galleryPhotos: [{ key: 'other' }] },
            { name: 'Буся', titlePhoto: {}, galleryPhotos: [{ key: 'gallery' }] },
            { name: 'Лев' },
        ]),
        [
            { cat: 'Ричмонд', key: 'cover', number: 1 },
            { cat: 'Ричмонд', key: 'other', number: 2 },
            { cat: 'Буся', key: 'gallery', number: 2 },
        ],
    );
});
