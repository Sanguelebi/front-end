// This function will allow us to preload images necessary, for the page to load.
// I think, this is only used for the banner, as it is the only page with a big
// background image going on.
export default function preloadImage(srcs: string[]) {
    for (const src of srcs) {
        return new Promise<void>((resolve) => {
            const image = new Image();
            image.onload = () => resolve();
            image.onerror = () => resolve(); // Don't block navigation forever if it fails
            image.src = src;
        });
    }
}
