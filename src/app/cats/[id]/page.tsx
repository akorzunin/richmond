import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import NotFound from '@/app/not-found';
import { getCatImageMetadataUrl, getCatMetadata } from '@/preview/catMetadata';
import getCatAgeNote from '@/utils/getCatAgeNote';
import { toast } from 'sonner';
import { Camera, Trash2, Pencil, ImagePlus, Share2, X } from 'lucide-react';
import AddPostModal, { MAX_FILE_SIZE, MAX_UPLOAD_SIZE } from '@/components/AddPostModal';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import ViewPhotoModal from '@/components/ViewPhotoModal';
import StatField from '@/components/StatField';
import { Popover, PopoverTrigger, PopoverContent, PopoverClose } from '@/components/ui/popover';
import makeFirstCharUppercase from '@/utils/makeFirstCharUppercase';
import { getCatShareData } from '@/utils/shareCat';
import { auth } from '../../../lib/auth';
import { ResponseError } from '@/client';
import {
    API_URL,
    catApi,
    getOriginalPhoto,
    getImagePath,
    isGifImage,
    postApi,
    updatePostImages,
} from '../../../config';
import {
    InternalApiCatCatResponse,
    InternalApiPostListPostsResponse,
    InternalApiPostPostResponse,
    RichmondApiInternalApiFileutilFileMetadata,
} from '../../../client/models';
import { TyCat } from '../../../types';
import { catQueryKeys, postQueryKeys, catQuery, postsQuery } from '../../../hooks/useCatData';
import { useUser } from '@/hooks/useUser';

const EditCatModal = lazy(() => import('@/components/EditCatModal'));

const mapToTyCat = (cat: InternalApiCatCatResponse): TyCat & { imageUrl: string } => {
    const birthDate = cat.birthDate ? new Date(cat.birthDate) : new Date();
    const now = new Date();
    const age = cat.birthDate
        ? Math.floor((now.getTime() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000))
        : 0;
    return {
        id: cat.catId ?? 0,
        ownerId: cat.ownerId ?? null,
        name: cat.name ?? '',
        age,
        birthDate: cat.birthDate ?? undefined,
        weight: cat.weight ?? 0,
        breed: cat.breed ?? '',
        habits: cat.habits ? cat.habits.split(',').map((h: string) => h.trim()) : [],
        description: cat.description ?? '',
        imageUrl: getCatImageMetadataUrl(
            API_URL,
            cat.titlePhoto?.key,
            getImagePath(cat.titlePhoto, 'preview'),
        ),
        logo_path: getImagePath(cat.titlePhoto, 'preview'),
        logo_original_path: getImagePath(cat.titlePhoto, 'original'),
        gallery: cat.galleryPhotos?.map((photo) => getImagePath(photo, 'thumbnail')).filter(Boolean) ?? [],
        gallery_original:
            cat.galleryPhotos?.map((photo) => getImagePath(photo, 'original')).filter(Boolean) ?? [],
    };
};

type PreviewImage = {
    src: string;
    thumbnailSrc: string;
    isGif: boolean;
    alt: string;
    label: string;
};

type EditablePostPhoto =
    | {
          kind: 'existing';
          photo: RichmondApiInternalApiFileutilFileMetadata;
          preview: string;
          source: string;
      }
    | {
          kind: 'new';
          file: File;
          preview: string;
      };

const revokePostPhotoPreviews = (photos: EditablePostPhoto[]) => {
    photos.forEach((photo) => {
        if (photo.kind === 'new') URL.revokeObjectURL(photo.preview);
    });
};

const getPostPhotoFile = async (photo: Extract<EditablePostPhoto, { kind: 'existing' }>, index: number) => {
    const blob = await getOriginalPhoto(photo.source, photo.photo.key);
    const filename = photo.photo.key?.split('/').pop() || `post-photo-${index + 1}.jpg`;
    return new File([blob], filename, { type: blob.type || photo.photo.type || 'image/jpeg' });
};

const getPostPreviewImages = (post: InternalApiPostPostResponse): PreviewImage[] => {
    const photoUrls = (post.photos ?? [])
        .map((photo) => ({
            src: getImagePath(photo, 'original'),
            thumbnailSrc: getImagePath(photo, 'thumbnail'),
            isGif: isGifImage(photo),
        }))
        .filter((photo) => photo.src);

    return photoUrls.map((photo, index) => ({
        ...photo,
        alt: `${post.title} — фото ${index + 1}`,
        label: `${index + 1} / ${photoUrls.length}`,
    }));
};

const CatPage = () => {
    const { id } = useParams({ from: '/cats/$id' });
    const catId = Number(id);
    const [activeTab, setActiveTab] = useState<'gallery' | 'posts'>('gallery');
    const {
        data: cat,
        isPending: loading,
        error,
        refetch,
    } = useQuery({ ...catQuery(catId), select: mapToTyCat });
    const {
        data: posts = [],
        isPending: postsPending,
        isError: postsError,
    } = useQuery({
        ...postsQuery,
        enabled: activeTab === 'posts',
        select: (response) => (response.posts ?? []).filter((post) => post.catId === String(catId)),
    });
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const user = useUser();
    const isAdmin = user.data?.userRoles?.includes('ADMIN');
    const isCatOwner = (cat && user.data && user.data.id === cat.ownerId) || isAdmin;
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isAddPostModalOpen, setIsAddPostModalOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<InternalApiPostPostResponse | null>(null);
    const [postTitle, setPostTitle] = useState('');
    const [postBody, setPostBody] = useState('');
    const [postPhotos, setPostPhotos] = useState<EditablePostPhoto[]>([]);
    const [postPhotosChanged, setPostPhotosChanged] = useState(false);
    const [postError, setPostError] = useState('');
    const [isPostSaving, setIsPostSaving] = useState(false);
    const [deletingPostId, setDeletingPostId] = useState<number | null>(null);
    const postCameraInputRef = useRef<HTMLInputElement>(null);
    const postPhotoInputRef = useRef<HTMLInputElement>(null);
    const postPhotosRef = useRef<EditablePostPhoto[]>([]);
    const [isPhotoOpen, setIsPhotoOpen] = useState(false);
    const [postPreviewImages, setPostPreviewImages] = useState<PreviewImage[]>([]);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);

    useEffect(() => {
        postPhotosRef.current = postPhotos;
    }, [postPhotos]);

    useEffect(() => () => revokePostPhotoPreviews(postPhotosRef.current), []);

    const openImageModal = (index: number) => {
        setPostPreviewImages([]);
        setSelectedImageIndex(index);
        setIsPhotoOpen(true);
    };

    const openPostImageModal = (images: PreviewImage[], index: number) => {
        setPostPreviewImages(images);
        setSelectedImageIndex(index);
        setIsPhotoOpen(true);
    };

    if (loading) {
        return <div className="text-center text-xl py-20">Загружаем пушистика... 🐾</div>;
    }

    if (!cat) {
        if (error instanceof ResponseError && error.response.status === 404) return <NotFound />;
        return (
            <div className="text-center py-20">
                <p className="mb-4">Не удалось загрузить пушистика</p>
                <Button onClick={() => refetch()}>Попробовать снова</Button>
            </div>
        );
    }

    const { imageUrl } = cat;
    const metadata = getCatMetadata(cat.name, imageUrl);
    const hasGallery = cat.gallery.length > 0;
    const hasLogo = cat.logo_path !== '';

    const removeCat = async () => {
        const authHeader = await auth.getAuthorizationHeader();
        if (!authHeader) {
            return;
        }
        try {
            await catApi.apiV1CatIdDelete({
                id: catId,
                authorization: authHeader.Authorization,
            });
            await navigate({ to: '/cats', replace: true });
            queryClient.removeQueries({ queryKey: catQueryKeys.detail(catId) });
            await invalidateCatLists();
        } catch {
            toast.error('Не удалось удалить кота');
        }
    };

    const invalidateCatLists = () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: catQueryKeys.all }),
            queryClient.invalidateQueries({ queryKey: catQueryKeys.ofWeek }),
        ]);

    const handleCatUpdate = async () => {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: catQueryKeys.detail(catId) }),
            invalidateCatLists(),
        ]);
    };

    const handleShareCat = async () => {
        try {
            const shareData = getCatShareData(cat.name, window.location.href);
            if (navigator.share) {
                await navigator.share(shareData);
                return;
            }

            await navigator.clipboard.writeText(shareData.url ?? window.location.href);
            toast.success('Ссылка на пушистика скопирована');
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') return;
            toast.error('Не удалось поделиться пушистиком');
        }
    };

    const handlePostCreated = (post: InternalApiPostPostResponse) => {
        queryClient.setQueryData<InternalApiPostListPostsResponse>(
            postQueryKeys.all,
            (current) =>
                current && {
                    ...current,
                    posts: [post, ...(current.posts ?? [])],
                },
        );
        setActiveTab('posts');
    };

    const addPostPhotos = (files: File[]) => {
        const invalidFile = files.find(
            (file) => !file.type.startsWith('image/') || file.size > MAX_FILE_SIZE,
        );
        if (invalidFile) {
            setPostError(`Файл ${invalidFile.name} должен быть изображением до 10 МБ`);
            return;
        }

        const totalSize =
            postPhotos.reduce(
                (total, photo) => total + (photo.kind === 'new' ? photo.file.size : (photo.photo.size ?? 0)),
                0,
            ) + files.reduce((total, file) => total + file.size, 0);
        if (totalSize > MAX_UPLOAD_SIZE) {
            setPostError('Общий размер фотографий не должен превышать 32 МБ');
            return;
        }

        setPostPhotos((currentPhotos) => [
            ...currentPhotos,
            ...files.map((file) => ({ kind: 'new' as const, file, preview: URL.createObjectURL(file) })),
        ]);
        setPostPhotosChanged(true);
        setPostError('');
    };

    const handlePostPhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const input = event.currentTarget;
        addPostPhotos(Array.from(input.files ?? []));
        input.value = '';
    };

    const removePostPhoto = (index: number) => {
        setPostPhotos((currentPhotos) => {
            const photo = currentPhotos[index];
            if (photo?.kind === 'new') URL.revokeObjectURL(photo.preview);
            return currentPhotos.filter((_, photoIndex) => photoIndex !== index);
        });
        setPostPhotosChanged(true);
        setPostError('');
    };

    const openPostEditor = (post: InternalApiPostPostResponse) => {
        setPostPhotos((currentPhotos) => {
            revokePostPhotoPreviews(currentPhotos);
            return (post.photos ?? []).map((photo) => ({
                kind: 'existing' as const,
                photo,
                preview:
                    getImagePath(photo, 'thumbnail') ||
                    getImagePath(photo, 'preview') ||
                    getImagePath(photo, 'original'),
                source:
                    getImagePath(photo, 'original') ||
                    getImagePath(photo, 'preview') ||
                    getImagePath(photo, 'thumbnail'),
            }));
        });
        setPostPhotosChanged(false);
        setEditingPost(post);
        setPostTitle(post.title ?? '');
        setPostBody(post.body ?? '');
        setPostError('');
    };

    const closePostEditor = () => {
        setPostPhotos((currentPhotos) => {
            revokePostPhotoPreviews(currentPhotos);
            return [];
        });
        setPostPhotosChanged(false);
        setEditingPost(null);
        setPostError('');
    };

    const updatePost = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!editingPost) {
            setPostError('Не удалось определить запись');
            return;
        }
        const postId = Number(editingPost.postId);
        if (!postTitle.trim()) {
            setPostError('Добавьте заголовок записи');
            return;
        }
        if (!Number.isInteger(postId)) {
            setPostError('Не удалось определить запись');
            return;
        }

        const textChanged =
            postTitle.trim() !== (editingPost?.title ?? '') || postBody.trim() !== (editingPost?.body ?? '');
        if (!textChanged && !postPhotosChanged) {
            closePostEditor();
            return;
        }

        setIsPostSaving(true);
        setPostError('');
        try {
            const authorization = await auth.getAuthorizationHeader();
            if (!authorization) {
                setPostError('Войдите, чтобы редактировать запись');
                return;
            }

            const files = postPhotosChanged
                ? await Promise.all(
                      postPhotos.map((photo, index) =>
                          photo.kind === 'new' ? photo.file : getPostPhotoFile(photo, index),
                      ),
                  )
                : null;
            if (files) {
                const totalSize = files.reduce((total, file) => total + file.size, 0);
                if (files.some((file) => file.size > MAX_FILE_SIZE)) {
                    setPostError('Каждая фотография должна быть размером до 10 МБ');
                    return;
                }
                if (totalSize > MAX_UPLOAD_SIZE) {
                    setPostError('Общий размер фотографий не должен превышать 32 МБ');
                    return;
                }
            }

            let updatedPost = editingPost;
            if (textChanged) {
                updatedPost = await postApi.apiV1PostIdPut({
                    id: postId,
                    authorization: authorization.Authorization,
                    data: { title: postTitle.trim(), body: postBody.trim() },
                });
            }
            if (files) {
                updatedPost = await updatePostImages(postId, authorization.Authorization, files);
            }

            queryClient.setQueryData<InternalApiPostListPostsResponse>(
                postQueryKeys.all,
                (current) =>
                    current && {
                        ...current,
                        posts: current.posts?.map((post) =>
                            post.postId === editingPost?.postId
                                ? {
                                      ...post,
                                      title: updatedPost.title ?? postTitle.trim(),
                                      body: updatedPost.body ?? postBody.trim(),
                                      photos: updatedPost.photos ?? post.photos,
                                  }
                                : post,
                        ),
                    },
            );
            closePostEditor();
        } catch (error) {
            console.error('Update post error:', error);
            setPostError('Не удалось обновить запись. Попробуйте ещё раз');
        } finally {
            setIsPostSaving(false);
        }
    };

    const deletePost = async (post: InternalApiPostPostResponse) => {
        const postId = Number(post.postId);
        setDeletingPostId(postId);
        try {
            const authorization = await auth.getAuthorizationHeader();
            if (!authorization) {
                toast.error('Войдите, чтобы удалить запись');
                return;
            }

            await postApi.apiV1PostIdDelete({ id: postId, authorization: authorization.Authorization });
            queryClient.setQueryData<InternalApiPostListPostsResponse>(
                postQueryKeys.all,
                (current) =>
                    current && {
                        ...current,
                        posts: current.posts?.filter((currentPost) => currentPost.postId !== post.postId),
                    },
            );
        } catch (error) {
            console.error('Delete post error:', error);
            toast.error('Не удалось удалить запись. Попробуйте ещё раз');
        } finally {
            setDeletingPostId(null);
        }
    };

    return (
        <div className="min-h-screen px-0 py-2 sm:px-1 sm:py-4">
            <title>{metadata.title}</title>
            <meta name="description" content={metadata.description} />
            <meta property="og:title" content={metadata.title} />
            <meta property="og:description" content={metadata.description} />
            <meta property="og:type" content={metadata.openGraph.type} />
            <meta name="twitter:card" content={metadata.twitter.card} />
            {imageUrl && <meta property="og:image" content={imageUrl} />}
            <div className="max-w-6xl mx-auto">
                <Link to="/cats" className={buttonVariants({ className: 'mb-4 ml-4' })}>
                    ← Назад ко всем пушистикам
                </Link>

                <Card className="flex flex-col items-center gap-3 p-2 mb-6 shadow-xl rounded-2xl bg-white/70 dark:bg-default-50 backdrop-blur-md border border-default-200 dark:border-default-100 sm:items-start sm:flex-row sm:gap-4 sm:p-4 sm:mb-8">
                    {hasLogo ? (
                        <img
                            src={cat.logo_path}
                            className="w-full max-w-[25rem] aspect-square rounded-xl object-cover shadow-lg transition-opacity hover:opacity-90 sm:w-100 sm:h-100"
                            width={400}
                            height={400}
                            alt={cat.name}
                            loading="eager"
                            fetchPriority="high"
                            decoding="async"
                            onClick={() => openImageModal(-1)}
                        />
                    ) : (
                        <div className="shadow-lg rounded-xl w-full h-100 bg-default-100 dark:bg-default-200 flex flex-col items-center justify-center gap-4 border-2 border-dashed border-default-300 dark:border-default-100">
                            <Camera size={64} className="text-default-400" />
                            <p className="text-default-500 text-lg font-medium">Нет главного фото</p>
                            <p className="text-default-400 text-sm">
                                Пушистик пока не загрузил свою фотографию 😿
                            </p>
                        </div>
                    )}
                    <div className="flex flex-col w-full p-0 sm:p-4 ml-0 sm:ml-4 gap-2">
                        <div className="flex flex-nowrap justify-between">
                            <h1 className="text-3xl font-bold text-primary text-center sm:text-left">
                                {cat.name}
                            </h1>
                            <div className="flex flex-nowrap gap-2">
                                <Button
                                    variant="secondary"
                                    className="p-2 min-w-10"
                                    onClick={handleShareCat}
                                    aria-label={`Поделиться пушистиком ${cat.name}`}
                                >
                                    <Share2 size={20} />
                                </Button>
                                {isCatOwner && (
                                    <>
                                        <Button
                                            variant="success"
                                            className="p-2 min-w-10"
                                            onClick={() => setIsAddPostModalOpen(true)}
                                            aria-label="Добавить запись"
                                        >
                                            <ImagePlus size={20} />
                                        </Button>
                                        <Button
                                            className="p-2 min-w-10"
                                            onClick={() => setIsEditModalOpen(true)}
                                            aria-label="Редактировать кота"
                                        >
                                            <Pencil size={20} />
                                        </Button>
                                        <Popover>
                                            <PopoverTrigger
                                                aria-label="Удалить запись"
                                                render={
                                                    <Button variant="destructive" className="p-2 min-w-10" />
                                                }
                                            >
                                                <Trash2 size={20} />
                                            </PopoverTrigger>
                                            <PopoverContent className="p-4 w-50">
                                                <p className="mb-3 text-sm">Удалить пушистика?</p>
                                                <div className="flex justify-end gap-2">
                                                    <PopoverClose
                                                        render={<Button variant="outline" size="sm" />}
                                                    >
                                                        Нет
                                                    </PopoverClose>
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={removeCat}
                                                    >
                                                        Да
                                                    </Button>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    </>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-wrap items-stretch gap-3">
                            <StatField label="Возраст" color="primary">
                                <span>{cat.birthDate ? getCatAgeNote(cat.birthDate) : '—'}</span>
                            </StatField>

                            <StatField label="Вес" color="danger">
                                <span>{cat.weight} кг</span>
                            </StatField>

                            <StatField label="Порода" color="secondary">
                                <span>{cat.breed}</span>
                            </StatField>
                        </div>
                        <p className="text-foreground/70 mt-4 mb-4">
                            {cat.description ||
                                `Пушистик ${cat.name} пока не добавил описание, может быть ему дать вкусняшку, чтобы он рассказал о себе?`}
                        </p>
                        <div className="space-y-3">
                            <p className="font-semibold text-foreground flex items-center justify-start gap-2">
                                🌟 Любимые привычки
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {cat.habits.length ? (
                                    cat.habits.map((habit, i) => (
                                        <Badge key={habit.toLocaleLowerCase('ru-RU') + i}>
                                            {`${makeFirstCharUppercase(habit)}`}
                                        </Badge>
                                    ))
                                ) : (
                                    <p className="text-sm text-foreground/60">Пока нет привычек</p>
                                )}
                            </div>
                        </div>
                    </div>
                </Card>

                <div
                    role="tablist"
                    aria-label={`Разделы ${cat.name}`}
                    className="mb-4 flex gap-1 rounded-xl border border-default-200 bg-white/70 p-1 shadow-sm backdrop-blur-md dark:border-default-100 dark:bg-default-50"
                >
                    <button
                        id="gallery-tab"
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'gallery'}
                        aria-controls="gallery-panel"
                        onClick={() => setActiveTab('gallery')}
                        className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${activeTab === 'gallery' ? 'bg-primary text-primary-foreground shadow' : 'text-foreground/70 hover:bg-primary/10 hover:text-primary'}`}
                    >
                        Галерея
                    </button>
                    <button
                        id="posts-tab"
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'posts'}
                        aria-controls="posts-panel"
                        onClick={() => setActiveTab('posts')}
                        className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${activeTab === 'posts' ? 'bg-primary text-primary-foreground shadow' : 'text-foreground/70 hover:bg-primary/10 hover:text-primary'}`}
                    >
                        Посты
                    </button>
                </div>

                {activeTab === 'gallery' ? (
                    <div
                        id="gallery-panel"
                        role="tabpanel"
                        aria-labelledby="gallery-tab"
                        className="bg-white/70 dark:bg-default-50 backdrop-blur-md rounded-2xl py-6 px-1 shadow-xl border border-default-200 dark:border-default-100"
                    >
                        <h2 className="text-2xl font-bold text-center mb-6 text-primary">
                            Галерея {cat.name} 🐾
                        </h2>

                        {hasGallery ? (
                            <div className="columns-2 sm:columns-2 md:columns-3 lg:columns-4 gap-1">
                                {cat.gallery.map((image, index) => (
                                    <div key={image} className="break-inside-avoid mb-1">
                                        <button
                                            type="button"
                                            onClick={() => openImageModal(index + 1)}
                                            className="w-full cursor-pointer"
                                        >
                                            <img
                                                alt={`${cat.name} фото ${index + 1}`}
                                                src={image}
                                                width={480}
                                                loading="lazy"
                                                decoding="async"
                                                className="w-full rounded-xl hover:scale-[1.02] transition-transform duration-200"
                                            />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 px-4">
                                <div className="bg-default-100 dark:bg-default-200 rounded-2xl p-8 max-w-md w-full text-center border-2 border-dashed border-default-300 dark:border-default-100">
                                    <Camera size={80} className="text-default-400 mx-auto mb-4" />
                                    <h3 className="text-xl font-bold text-default-600 mb-2">Галерея пуста</h3>
                                    <p className="text-default-500 mb-4">
                                        {cat.name} ещё не загрузил ни одной фотографии в галерею
                                    </p>
                                    <div className="flex flex-col gap-2 text-sm text-default-400">
                                        <p>🐱 Пушистик стесняется фотокамеры</p>
                                        <p>📸 Фотограф ещё не добрался до котика</p>
                                        <p>😴 Кот спит и не позирует</p>
                                    </div>
                                    <div className="mt-6">
                                        <Button onClick={() => setIsAddPostModalOpen(true)}>
                                            <Camera size={18} />
                                            Добавить фото пушистика
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <section
                        id="posts-panel"
                        role="tabpanel"
                        aria-labelledby="posts-tab"
                        className="rounded-2xl border border-default-200 bg-white/70 p-4 shadow-xl backdrop-blur-md dark:border-default-100 dark:bg-default-50 sm:p-6"
                    >
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-2xl font-bold text-primary">Записи о {cat.name}</h2>
                            {isCatOwner && (
                                <Button variant="success" onClick={() => setIsAddPostModalOpen(true)}>
                                    <ImagePlus size={18} />
                                    Создать новый пост
                                </Button>
                            )}
                        </div>

                        {postsPending ? (
                            <p className="py-8 text-center text-foreground/60">Загружаем записи...</p>
                        ) : postsError && !posts.length ? (
                            <p role="alert" className="py-8 text-center text-danger">
                                Не удалось загрузить посты
                            </p>
                        ) : posts.length ? (
                            <div className="space-y-4">
                                {posts.map((post) => (
                                    <Card key={post.postId} className="bg-background/80">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex flex-nowrap gap-4 items-center">
                                                {post.createdAt && (
                                                    <p className="text-sm font-semibold p-2 border-r-1 border-b-1">
                                                        {new Date(post.createdAt).toLocaleDateString('ru-RU')}
                                                    </p>
                                                )}
                                                <h3 className="text-lg font-semibold">{post.title}</h3>
                                            </div>
                                            {isCatOwner && (
                                                <div className="flex shrink-0 items-center gap-2 p-2 pb-0">
                                                    <Button
                                                        size="sm"
                                                        className="p-2 min-w-10"
                                                        aria-label="Редактировать запись"
                                                        onClick={() => openPostEditor(post)}
                                                        disabled={deletingPostId !== null}
                                                    >
                                                        <Pencil size={16} />
                                                    </Button>
                                                    <Popover>
                                                        <PopoverTrigger
                                                            aria-label="Удалить запись"
                                                            render={
                                                                <Button
                                                                    variant="destructive"
                                                                    size="sm"
                                                                    className="p-2 min-w-10"
                                                                />
                                                            }
                                                        >
                                                            <Trash2 size={16} />
                                                        </PopoverTrigger>
                                                        <PopoverContent className="p-4 w-50">
                                                            <p className="mb-3">Удалить эту запись?</p>
                                                            <div className="flex gap-2 justify-end">
                                                                <PopoverClose
                                                                    render={
                                                                        <Button variant="outline" size="sm" />
                                                                    }
                                                                >
                                                                    Нет
                                                                </PopoverClose>
                                                                <Button
                                                                    variant="destructive"
                                                                    size="sm"
                                                                    onClick={() => deletePost(post)}
                                                                >
                                                                    Да
                                                                </Button>
                                                            </div>
                                                        </PopoverContent>
                                                    </Popover>
                                                </div>
                                            )}
                                        </div>
                                        <div className="p-2 pt-0">
                                            {post.body && (
                                                <p className="mt-2 whitespace-pre-wrap text-foreground/75">
                                                    {post.body}
                                                </p>
                                            )}
                                            {post.photos?.length
                                                ? (() => {
                                                      const postImages = getPostPreviewImages(post);
                                                      return (
                                                          postImages.length > 0 && (
                                                              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                                                                  {postImages.map((photo, index) => (
                                                                      <div
                                                                          key={`${photo.src}-${index}`}
                                                                          className="relative overflow-hidden rounded-lg"
                                                                      >
                                                                          <img
                                                                              onClick={() =>
                                                                                  openPostImageModal(
                                                                                      postImages,
                                                                                      index,
                                                                                  )
                                                                              }
                                                                              src={
                                                                                  photo.thumbnailSrc ||
                                                                                  photo.src
                                                                              }
                                                                              alt={photo.alt}
                                                                              width={480}
                                                                              height={480}
                                                                              loading="lazy"
                                                                              decoding="async"
                                                                              className="size-full cursor-pointer object-cover transition-transform duration-300 hover:scale-105"
                                                                          />
                                                                          {photo.isGif && (
                                                                              <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-overlay/65 dark:bg-overlay/80 px-2 py-1 text-xs font-semibold tracking-wide text-white shadow-sm">
                                                                                  GIF
                                                                              </span>
                                                                          )}
                                                                      </div>
                                                                  ))}
                                                              </div>
                                                          )
                                                      );
                                                  })()
                                                : null}
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-foreground/60">Пока что тут пусто...</p>
                        )}
                    </section>
                )}

                <AddPostModal
                    catId={cat.id}
                    catName={cat.name}
                    isOpen={isAddPostModalOpen}
                    onClose={() => setIsAddPostModalOpen(false)}
                    onCreated={handlePostCreated}
                />
                <Dialog
                    open={!!editingPost}
                    onOpenChange={(open) => {
                        if (!open) closePostEditor();
                    }}
                >
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                        <form onSubmit={updatePost} className="space-y-5">
                            <DialogHeader>
                                <DialogTitle className="text-2xl text-primary">
                                    Редактировать запись
                                </DialogTitle>
                                <DialogDescription>Измените заголовок или текст записи</DialogDescription>
                            </DialogHeader>
                            <Input
                                label="Заголовок *"
                                value={postTitle}
                                onChange={(event) => {
                                    setPostTitle(event.target.value);
                                    setPostError('');
                                }}
                                maxLength={200}
                                required
                            />
                            <Textarea
                                label="Текст"
                                value={postBody}
                                onChange={(event) => {
                                    setPostBody(event.target.value);
                                    setPostError('');
                                }}
                                maxLength={5000}
                                rows={4}
                            />
                            <div className="space-y-3">
                                <p className="text-sm font-medium text-foreground/80">Фотографии</p>
                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        variant="soft"
                                        type="button"
                                        onClick={() => postCameraInputRef.current?.click()}
                                        disabled={isPostSaving}
                                    >
                                        <Camera size={18} />
                                        Снять фото
                                    </Button>
                                    <Button
                                        variant="soft-secondary"
                                        type="button"
                                        onClick={() => postPhotoInputRef.current?.click()}
                                        disabled={isPostSaving}
                                    >
                                        <ImagePlus size={18} />
                                        Добавить фото
                                    </Button>
                                </div>
                                <input
                                    ref={postCameraInputRef}
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    onChange={handlePostPhotoChange}
                                    className="hidden"
                                />
                                <input
                                    ref={postPhotoInputRef}
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handlePostPhotoChange}
                                    className="hidden"
                                />
                                <p className="text-xs text-foreground/50">
                                    Удалите ненужные фото или добавьте новые. Можно удалить все фотографии.
                                </p>
                                {postPhotos.length > 0 && (
                                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                        {postPhotos.map((photo, index) => (
                                            <div
                                                key={`${photo.kind === 'new' ? photo.preview : photo.photo.key || photo.source}-${index}`}
                                                className="relative aspect-square"
                                            >
                                                <img
                                                    src={photo.preview}
                                                    alt={`Фото записи ${index + 1}`}
                                                    className="size-full rounded-lg object-cover shadow"
                                                />
                                                <button
                                                    type="button"
                                                    aria-label={`Удалить фото ${index + 1}`}
                                                    onClick={() => removePostPhoto(index)}
                                                    disabled={isPostSaving}
                                                    className="absolute -right-2 -top-2 rounded-full bg-danger p-1 text-white shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {postError && (
                                <p
                                    role="alert"
                                    className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700"
                                >
                                    {postError}
                                </p>
                            )}
                            <DialogFooter>
                                <Button variant="muted" type="button" onClick={closePostEditor}>
                                    Отмена
                                </Button>
                                <Button type="submit" disabled={isPostSaving}>
                                    {isPostSaving ? 'Сохраняем...' : 'Сохранить'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
                <ViewPhotoModal
                    cat={cat}
                    isOpen={isPhotoOpen}
                    onClose={() => setIsPhotoOpen(false)}
                    onOpenChange={setIsPhotoOpen}
                    selectedImageIndex={selectedImageIndex}
                    setSelectedImageIndex={setSelectedImageIndex}
                    images={postPreviewImages}
                />
                {isEditModalOpen && (
                    <Suspense fallback={null}>
                        <EditCatModal
                            cat={cat}
                            isOpen={isEditModalOpen}
                            onClose={() => setIsEditModalOpen(false)}
                            onUpdate={handleCatUpdate}
                        />
                    </Suspense>
                )}
            </div>
        </div>
    );
};

export default CatPage;
