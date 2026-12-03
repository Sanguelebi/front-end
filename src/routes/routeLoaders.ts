import preloadImage from '@/routes/preloadImage';

export async function choosePlatformLoader() {
    await preloadImage(['/choose.webp']);
    return null;
}
