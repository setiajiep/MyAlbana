const APK_URL = 'https://github.com/setiajiep/MyAlbana/releases/download/android-v2.0.5/MyAlbana-v2.0.5.apk';
const APK_FILENAME = 'MyAlbana-v2.0.5.apk';

export async function onRequestGet() {
    try {
        const upstream = await fetch(APK_URL, {
            redirect: 'follow',
            cf: { cacheTtl: 300, cacheEverything: true },
        });
        if (!upstream.ok || !upstream.body) {
            return Response.redirect(APK_URL, 302);
        }

        const headers = new Headers();
        headers.set('Content-Type', 'application/vnd.android.package-archive');
        headers.set('Content-Disposition', `attachment; filename="${APK_FILENAME}"`);
        headers.set('Cache-Control', 'public, max-age=300');
        headers.set('X-Robots-Tag', 'noindex');
        const contentLength = upstream.headers.get('Content-Length');
        if (contentLength) {
            headers.set('Content-Length', contentLength);
        }

        return new Response(upstream.body, { status: 200, headers });
    } catch {
        return Response.redirect(APK_URL, 302);
    }
}
