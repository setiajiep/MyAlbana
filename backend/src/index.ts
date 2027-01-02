import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './types/env.d';

// Import routes
import authRoutes from './routes/auth.routes';
import santriRoutes from './routes/santri.routes';
import guruRoutes from './routes/guru.routes';
import kitabRoutes from './routes/kitab.routes';
import absensiRoutes from './routes/absensi.routes';
import absensiGuruRoutes from './routes/absensi_guru.routes';
import jurnalRoutes from './routes/jurnal.routes';
import landingRoutes from './routes/landing.routes';
import dashboardRoutes from './routes/dashboard.routes';
import userRoutes from './routes/user.routes';
import rolesRoutes from './routes/roles.routes';
import kelasRoutes from './routes/kelas.routes';
import sesiRoutes from './routes/sesi.routes';
import kegiatanRoutes from './routes/kegiatan.routes';
import alumniRoutes from './routes/alumni.routes';
import pengajuanRoutes from './routes/pengajuan.routes';
import kalenderRoutes from './routes/kalender.routes';
import liburRutinRoutes from './routes/libur_rutin.routes';
import targetHarianRoutes from './routes/target_harian.routes';
import uploadRoutes from './routes/upload.routes';
import jadwalTerobosanRoutes from './routes/jadwal_terobosan.routes';
import ortuRoutes from './routes/ortu.routes';
import perizinanRoutes from './routes/perizinan.routes';
import penitipanRoutes from './routes/penitipan.routes';
import keuanganRoutes, { keuanganPublicRoutes } from './keuangan/index';

const app = new Hono<{ Bindings: Env }>();

// CORS middleware
app.use('*', cors({
    origin: (origin) => {
        // [PERBAIKAN CORS] Ijinkan semua local port untuk memfasilitasi Vite dev.
        if (!origin) return 'http://localhost:5173';
        if (origin.startsWith('http://localhost:')) return origin;
        if (
            origin === 'https://myalbana.pages.dev' ||
            origin.endsWith('.pages.dev') ||
            origin === 'https://ponpesburhanalbana.web.id' ||
            origin === 'http://ponpesburhanalbana.web.id'
        ) return origin;
        return 'https://myalbana.pages.dev';
    },
    allowMethods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Range'],
    exposeHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length'],
    credentials: true,
}));

// Health check
app.get('/', (c) => c.json({ success: true, message: 'MyAlbana API v1.0' }));

// Routes
app.route('/api/auth', authRoutes);
app.route('/api/santri', santriRoutes);
app.route('/api/guru', guruRoutes);
app.route('/api/kitab', kitabRoutes);
app.route('/api/absensi', absensiRoutes);
app.route('/api/absensi-guru', absensiGuruRoutes);
app.route('/api/jurnal', jurnalRoutes);
app.route('/api/landing', landingRoutes);
app.route('/api/dashboard', dashboardRoutes);
app.route('/api/users', userRoutes);
app.route('/api/roles', rolesRoutes);
app.route('/api/kelas', kelasRoutes);
app.route('/api/kelas', jadwalTerobosanRoutes);
app.route('/api/sesi', sesiRoutes);
app.route('/api/kegiatan', kegiatanRoutes);
app.route('/api/alumni', alumniRoutes);
app.route('/api/pengajuan-kembali', pengajuanRoutes);
app.route('/api/kalender', kalenderRoutes);
app.route('/api/libur-rutin', liburRutinRoutes);
app.route('/api/target-harian', targetHarianRoutes);
app.route('/api/upload', uploadRoutes);
app.route('/api/ortu', ortuRoutes);
app.route('/api/perizinan', perizinanRoutes);
app.route('/api/penitipan', penitipanRoutes);
app.route('/api/keuangan', keuanganRoutes);
app.route('/api/public/keuangan', keuanganPublicRoutes);

// 404 handler
app.notFound((c) => c.json({ success: false, error: 'Not Found', message: 'Route not found' }, 404));

// Global error handler
app.onError((err, c) => {
    console.error('Global error:', err);
    return c.json({ success: false, error: 'Internal Server Error', message: 'Something went wrong' }, 500);
});

export default app;
