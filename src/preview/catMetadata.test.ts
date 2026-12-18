import assert from 'node:assert/strict';
import test from 'node:test';
import { getCatImageMetadataUrl, getCatMetadata } from './catMetadata.ts';

test('uses the public file endpoint for social preview images', () => {
    assert.equal(
        getCatImageMetadataUrl(
            'https://api.example.com',
            'cat/12/photo file.jpg',
            'https://s3.example.com/fallback.jpg',
        ),
        'https://api.example.com/api/v1/file/cat/12/photo%20file.jpg?quality=preview',
    );
});

test('falls back to the stored image URL when a legacy photo has no key', () => {
    assert.equal(
        getCatImageMetadataUrl('https://api.example.com', undefined, 'https://s3.example.com/fallback.jpg'),
        'https://s3.example.com/fallback.jpg',
    );
});

test('uses the cat name and main photo in social previews', () => {
    const metadata = getCatMetadata('Барсик', 'https://images.example.com/cat.jpg');
    assert.equal(metadata.title, 'Барсик');
    assert.deepEqual(metadata.openGraph, {
        title: 'Барсик',
        description: 'Посмотри на пушистика по имени Барсик 😺🐾',
        type: 'website',
        images: [{ url: 'https://images.example.com/cat.jpg', alt: 'Барсик' }],
    });
    assert.deepEqual(metadata.twitter, {
        card: 'summary_large_image',
        title: 'Барсик',
        description: 'Посмотри на пушистика по имени Барсик 😺🐾',
        images: [{ url: 'https://images.example.com/cat.jpg', alt: 'Барсик' }],
    });
});

test('handles a cat without a name or main photo', () => {
    const metadata = getCatMetadata(undefined, '');
    assert.equal(metadata.title, 'Пушистик дня');
    assert.deepEqual(metadata.openGraph?.images, []);
    assert.equal(metadata.twitter?.card, 'summary');
});
