import { lazy, Suspense, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, PawPrint } from 'lucide-react';
import type { InternalApiCatCatResponse } from '@/client';
import { getImagePath } from '@/config';

const PhotoSlider = lazy(async () => {
    const [viewer] = await Promise.all([
        import('react-photo-view'),
        import('react-photo-view/dist/react-photo-view.css'),
    ]);
    return { default: viewer.PhotoSlider };
});

function HolidaySeal() {
    return (
        <svg className="portrait-seal" viewBox="0 0 120 120" role="img" aria-label="С Новым 2027 годом!">
            <defs>
                <path id="seal-top" d="M14 60a46 46 0 0 1 92 0" />
                <path id="seal-bottom" d="M8 60a52 52 0 0 0 104 0" />
            </defs>
            <circle cx="60" cy="60" r="59" fill="#fff3da" />
            <g stroke="currentColor" fill="none">
                <circle cx="60" cy="60" r="55" />
                <circle cx="60" cy="60" r="39" strokeDasharray="1 3" />
            </g>
            <g fill="currentColor" fontWeight="800" fontSize="10" letterSpacing="2" textAnchor="middle">
                <text>
                    <textPath href="#seal-top" startOffset="50%">
                        С НОВЫМ
                    </textPath>
                </text>
                <text>
                    <textPath href="#seal-bottom" startOffset="50%">
                        ГОДОМ!
                    </textPath>
                </text>
                <text x="61" y="87" fontSize="14">
                    2027
                </text>
                <path d="M12 52l2 6 5 2-5 2-2 6-2-6-5-2 5-2zm96 0 2 6 5 2-5 2-2 6-2-6-5-2 5-2z" />
            </g>
            <PawPrint x="40" y="31" width="40" height="40" fill="currentColor" strokeWidth="1.25" />
        </svg>
    );
}

export default function Portrait({ cat }: { cat?: InternalApiCatCatResponse }) {
    const [index, setIndex] = useState(0);
    const [open, setOpen] = useState(false);
    const [failed, setFailed] = useState<string[]>([]);
    const photos = [cat?.titlePhoto, ...(cat?.galleryPhotos ?? [])]
        .map((photo, key) => ({
            key,
            preview: getImagePath(photo) || getImagePath(photo, 'original'),
            src: getImagePath(photo, 'original') || getImagePath(photo),
        }))
        .filter(
            (photo, i, all) =>
                photo.preview &&
                !failed.includes(photo.preview) &&
                all.findIndex((item) => item.src === photo.src) === i,
        );
    const count = photos.length;
    const current = Math.min(index, Math.max(count - 1, 0));
    const photo = photos[current];
    const change = (step: number) => setIndex((current + step + count) % count);

    return (
        <figure className="portrait" aria-label="Фотоальбом">
            <svg className="portrait-stars" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
                <path d="M34 14Q37 45 60 49Q37 53 34 84Q31 53 8 49Q31 45 34 14M72 0Q74 17 87 20Q74 23 72 40Q70 23 57 20Q70 17 72 0M78 64Q80 74 87 76Q80 78 78 88Q76 78 69 76Q76 74 78 64" />
            </svg>
            <div className="portrait-frame">
                {photo ? (
                    <button
                        className="portrait-open"
                        type="button"
                        aria-label="Открыть фотографию целиком"
                        onClick={() => setOpen(true)}
                    >
                        <img
                            key={photo.preview}
                            src={photo.preview}
                            alt={cat?.name}
                            fetchPriority="high"
                            onError={() => setFailed((list) => [...list, photo.preview])}
                        />
                        <span>
                            <Maximize2 size={18} />
                        </span>
                    </button>
                ) : cat ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3">
                        <PawPrint size={48} strokeWidth={1.3} />
                        Фотография недоступна
                    </div>
                ) : (
                    <img src={`${import.meta.env.BASE_URL}rich.jpg`} alt="" />
                )}
                {count > 1 && (
                    <div className="portrait-controls">
                        <button type="button" aria-label="Предыдущая фотография" onClick={() => change(-1)}>
                            <ChevronLeft size={20} />
                        </button>
                        <span aria-live="polite" aria-atomic="true">
                            {current + 1} <span className="mx-1 opacity-60">/</span> {count}
                        </span>
                        <button type="button" aria-label="Следующая фотография" onClick={() => change(1)}>
                            <ChevronRight size={20} />
                        </button>
                    </div>
                )}
            </div>
            <HolidaySeal />
            {open && photo && (
                <Suspense fallback={null}>
                    <PhotoSlider
                        images={photos}
                        visible
                        index={current}
                        onIndexChange={setIndex}
                        onClose={() => setOpen(false)}
                        maskOpacity={0.9}
                        maskClassName="dark:bg-overlay/90!"
                        photoClosable
                    />
                </Suspense>
            )}
        </figure>
    );
}
