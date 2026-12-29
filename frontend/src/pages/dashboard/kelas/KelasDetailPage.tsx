import React, { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../../../utils/error';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { kelasService } from '../../../services/kelasService';
import { santriService, guruService, kitabService, absensiService } from '../../../services/services';
import { kegiatanService } from '../../../services/kegiatanService';
import { useAuth } from '../../../contexts/AuthContext';
import { isFullAdmin } from '../../../utils/permissions';
import { Modal, ConfirmDialog } from '../../../components/ui/Modal';
import { GenerateJadwalModal } from '../../../components/ui/GenerateJadwalModal';
import { SantriDetailModal, type SantriRecord } from '../../../components/ui/SantriDetailModal';
import { SantriAvatar } from '../../../components/ui/SantriAvatar';
import { SantriEditModal } from '../../../components/ui/SantriEditModal';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../../components/ui/Toast';
import { Badge } from '../../../components/ui/Badge';
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import {
    ArrowLeft, Users, Plus, CheckCircle2,
    GraduationCap, BookOpen, ClipboardList, BookMarked as BookMarkedIcon,
    Trash2, Save, BarChart3, TrendingUp, Clock, ChevronRight,
    Zap, Calendar, Target,
    FileText, Settings, Edit, Sparkles
} from 'lucide-react';

import { sesiService } from '../../../services/sesiService';
import { kalenderService, liburRutinService } from '../../../services/kalenderService';

type TabType = 'overview' | 'santri' | 'guru' | 'kitab' | 'absensi' | 'jurnal' | 'progres_guru' | 'progres_materi' | 'sesi_kalender' | 'jadwal_mengajar' | 'terobosan';

interface WindowWithModalFlags extends Window {
    __albanaClosingModal?: boolean;
    __albanaModalJustPopped?: boolean;
}

interface KelasInfo {
    id: number;
    nama_kelas: string;
    gedung?: string;
    keterangan?: string;
}

interface SantriInKelasItem extends SantriRecord {
    santri_id?: number;
    user_id?: number;
    no_hp?: string;
    is_ketua?: number;
    status_validasi?: string;
}

interface GuruInKelasItem {
    id: number;
    guru_id?: number;
    nama: string;
    nama_guru?: string;
    kitab_id?: number;
    nama_kitab?: string;
    jilid?: number;
    start_page?: number;
    end_page?: number;
    target_label?: string;
    start_date?: string;
    target_date?: string;
    start_sesi_id?: number;
    target_sesi_id?: number;
    periode_id?: number;
    total_target_pages?: number;
    expected_page_now?: number;
    current_page?: number;
    isBehind?: boolean;
    [key: string]: unknown;
}

interface KitabJilidItem {
    id?: number;
    nomor_jilid: number;
    halaman_awal: number;
    halaman_akhir: number;
}

interface KitabLibraryItem {
    id: number;
    nama_kitab: string;
    jumlah_jilid?: number;
    jilid?: KitabJilidItem[];
}

interface KitabInKelasItem {
    id: number;
    kitab_id: number;
    nama_kitab: string;
    total_halaman?: number;
    keterangan?: string;
    tahun?: string | number;
    status?: string;
    start_date?: string;
    target_date?: string;
    start_sesi_id?: number;
    target_sesi_id?: number;
    start_sesi_nama?: string;
    target_sesi_nama?: string;
    current_page?: number;
    expected_page_now?: number;
    isBehind?: boolean;
    jilidBreakdown?: GuruInKelasItem[];
    [key: string]: unknown;
}

interface AbsensiHistoryItem {
    id?: number;
    santri_id: number;
    santri_nama?: string;
    nama?: string;
    tanggal: string;
    sesi_id?: number | null;
    nama_sesi?: string;
    status: string;
    waktu_absen?: string;
    catatan?: string;
}

interface JurnalItem {
    id: number;
    tanggal: string;
    kelas_id?: number;
    sesi_id?: number;
    nama_sesi?: string;
    kitab_id?: number;
    nama_kitab?: string;
    jilid?: number;
    halaman?: string;
    catatan?: string;
    guru_id?: number;
    guru_nama?: string;
    guru_user_id?: number;
    [key: string]: unknown;
}

interface SesiItem {
    id: number;
    nama_sesi: string;
    jam_mulai: string;
    jam_selesai: string;
    urutan?: number;
    aktif: number;
}

interface KalenderItem {
    id: number;
    tanggal: string;
    sesi_id?: number | null;
    nama_sesi?: string;
    status: string;
    keterangan?: string;
}

interface LiburRutinItem {
    id: number;
    hari: number;
    minggu_ke: number;
    sesi_ids?: number[] | null;
    keterangan?: string;
}

interface JadwalMengajarItem {
    id: number;
    tanggal: string;
    sesi_id: number;
    nama_sesi?: string;
    guru_id: number;
    guru_nama?: string;
    target_halaman?: string;
    catatan?: string;
}

interface TerobosanItem {
    id: number;
    tanggal: string;
    sesi_id: number;
    nama_sesi?: string;
    guru_id: number;
    guru_nama?: string;
    nama_guru?: string;
    jilid?: string | number;
    hadits_dari?: string;
    hadits_sampai?: string;
    keterangan?: string;
}

interface PeriodeProgress {
    id: number;
    kitab_id?: number;
    nama_kitab?: string;
    tahun?: string | number;
    keterangan?: string;
    status?: string;
    start_date?: string;
    target_date?: string;
    start_sesi_id?: number;
    target_sesi_id?: number;
    total_halaman?: number;
}

interface ProgressDataState {
    guru: GuruInKelasItem[];
    kitab: KitabInKelasItem[];
    periodes?: PeriodeProgress[];
    active_periode?: PeriodeProgress | null;
    current_sesi?: SesiItem | null;
}

export function KelasDetailPage() {
    const { id: paramId } = useParams();
    const kelasId = paramId ? parseInt(paramId, 10) : 1;
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();

    const urlTab = searchParams.get('tab') as TabType | null;
    const [activeTab, setActiveTab] = useState<TabType>(urlTab || 'overview');

    useEffect(() => {
        if (urlTab) {
            setActiveTab(urlTab);
        }
    }, [urlTab]);
    const [kelasData, setKelasData] = useState<KelasInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Tab Data
    const [santriInKelas, setSantriInKelas] = useState<SantriInKelasItem[]>([]);
    const [guruInKelas, setGuruInKelas] = useState<GuruInKelasItem[]>([]);
    const [kitabInKelas, setKitabInKelas] = useState<KitabInKelasItem[]>([]);
    const [absensiHistory, setAbsensiHistory] = useState<AbsensiHistoryItem[]>([]);
    const [jurnalHistory, setJurnalHistory] = useState<JurnalItem[]>([]);
    const [editingJurnal, setEditingJurnal] = useState<JurnalItem | null>(null);
    const [deleteJurnalTarget, setDeleteJurnalTarget] = useState<JurnalItem | null>(null);
    const [deleteJurnalLoading, setDeleteJurnalLoading] = useState(false);
    const [savingJurnal, setSavingJurnal] = useState(false);
    const [jurnalEditForm, setJurnalEditForm] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        sesi_id: 0,
        kitab_id: 0,
        jilid: 1,
        halaman: '',
        catatan: '',
        guru_id: 0
    });
    const [progressData, setProgressData] = useState<ProgressDataState>({ guru: [], kitab: [] });
    const [selectedPeriodeId, setSelectedPeriodeId] = useState<string>('');
    const [sesiList, setSesiList] = useState<SesiItem[]>([]);
    const [kalenderList, setKalenderList] = useState<KalenderItem[]>([]);
    const [liburRutinList, setLiburRutinList] = useState<LiburRutinItem[]>([]);
    const [jadwalMengajarList, setJadwalMengajarList] = useState<JadwalMengajarItem[]>([]);
    const [terobosanList, setTerobosanList] = useState<TerobosanItem[]>([]);
    const [jadwalFilter, setJadwalFilter] = useState<'upcoming' | 'all'>('upcoming');
    const [jadwalSearch, setJadwalSearch] = useState('');
    const [terobosanSearch, setTerobosanSearch] = useState('');
    const [isJadwalModalOpen, setIsJadwalModalOpen] = useState(false);
    const [isTerobosanModalOpen, setIsTerobosanModalOpen] = useState(false);
    const [editingTerobosan, setEditingTerobosan] = useState<TerobosanItem | null>(null);
    const [jadwalForm, setJadwalForm] = useState({ tanggal: new Date().toISOString().split('T')[0], sesi_id: 0, guru_id: 0, target_halaman: '4.36', catatan: '' });
    const [terobosanForm, setTerobosanForm] = useState({ tanggal: new Date().toISOString().split('T')[0], sesi_id: 0, guru_id: 0, jilid: '1', hadits_dari: '', hadits_sampai: '', keterangan: '' });

    // Modals & Forms
    const [isSantriModalOpen, setIsSantriModalOpen] = useState(false);
    const [isGuruModalOpen, setIsGuruModalOpen] = useState(false);
    const [editingGuruId, setEditingGuruId] = useState<number | null>(null);
    const [isKitabModalOpen, setIsKitabModalOpen] = useState(false);
    const [isAgendaModalOpen, setIsAgendaModalOpen] = useState(false);
    const [isSesiEditModalOpen, setIsSesiEditModalOpen] = useState(false);
    const [isLiburRutinModalOpen, setIsLiburRutinModalOpen] = useState(false);
    const [isGenerateJadwalModalOpen, setIsGenerateJadwalModalOpen] = useState(false);

    const [availableSantri, setAvailableSantri] = useState<SantriInKelasItem[]>([]);
    const [availableGuru, setAvailableGuru] = useState<GuruInKelasItem[]>([]);
    const [libraryKitab, setLibraryKitab] = useState<KitabLibraryItem[]>([]);

    const [selectedSantri, setSelectedSantri] = useState<number[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [santriSearch, setSantriSearch] = useState('');
    const [detailSantri, setDetailSantri] = useState<SantriRecord | null>(null);
    const [editSantriTarget, setEditSantriTarget] = useState<SantriRecord | null>(null);
    const [progresFilter, setProgresFilter] = useState<'all' | 'ontrack' | 'behind'>('all');
    const [materiFilter, setMateriFilter] = useState<'all' | 'active' | 'ontrack' | 'behind'>('all');
    const [kitabTabFilter, setKitabTabFilter] = useState<'all' | 'aktif' | 'arsip'>('all');
    const [expandedAbsensi, setExpandedAbsensi] = useState<Record<string, boolean>>({});
    const [absensiStatusFilter, setAbsensiStatusFilter] = useState<'all' | 'hadir' | 'izin' | 'sakit' | 'alfa'>('all');

    const [guruForm, setGuruForm] = useState({
        guru_id: 0, kitab_id: 0, jilid: 1, start_page: '', end_page: '', target_label: '',
        start_date: new Date().toISOString().split('T')[0], start_sesi_id: 0,
        target_date: '', target_sesi_id: 0, periode_id: 0
    });
    const [kitabForm, setKitabForm] = useState({
        kitab_id: 0, total_halaman: '', keterangan: '',
        tahun: String(new Date().getFullYear()), status: 'aktif' as 'aktif' | 'arsip',
        start_date: new Date().toISOString().split('T')[0], start_sesi_id: 0,
        target_date: '', target_sesi_id: 0
    });
    const [agendaForm, setAgendaForm] = useState({ tanggal: new Date().toISOString().split('T')[0], sesi_id: '', status: 'libur', keterangan: '' });
    const [sesiForm, setSesiForm] = useState({ id: 0, nama_sesi: '', jam_mulai: '', jam_selesai: '', urutan: 0, aktif: 1 });
    const [liburRutinForm, setLiburRutinForm] = useState({ hari: 1, minggu_ke: 0, sesi_ids: [] as number[], keterangan: '' });

    const isAdmin = isFullAdmin(user);
    const isGuru = user?.role === 'guru';
    const canManageJurnal = (j: JurnalItem) => isAdmin || (isGuru && j.guru_user_id === user?.id);

    const openEditJurnalModal = async (j: JurnalItem) => {
        if (libraryKitab.length === 0) {
            try {
                const ktRes = await kitabService.getAll({ limit: 100 });
                setLibraryKitab(ktRes.data || []);
            } catch { /* ignore kitab prefetch failure */ }
        }
        if (isAdmin && availableGuru.length === 0) {
            try {
                const gRes = await guruService.getAll();
                setAvailableGuru(gRes.data || []);
            } catch { /* ignore kitab prefetch failure */ }
        }
        setJurnalEditForm({
            tanggal: String(j.tanggal || '').slice(0, 10) || new Date().toISOString().split('T')[0],
            sesi_id: j.sesi_id || sesiList[0]?.id || 0,
            kitab_id: j.kitab_id || 0,
            jilid: j.jilid || 1,
            halaman: j.halaman || '',
            catatan: j.catatan || '',
            guru_id: j.guru_id || 0
        });
        setEditingJurnal(j);
    };

    const handleUpdateJurnal = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingJurnal) return;
        setSavingJurnal(true);
        try {
            await kegiatanService.update(editingJurnal.id, {
                ...jurnalEditForm,
                kelas_id: editingJurnal.kelas_id || kelasId
            });
            addToast('success', 'Jurnal pengajian berhasil diperbarui');
            setEditingJurnal(null);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal memperbarui jurnal'));
        } finally {
            setSavingJurnal(false);
        }
    };

    const handleDeleteJurnal = async () => {
        if (!deleteJurnalTarget) return;
        setDeleteJurnalLoading(true);
        try {
            await kegiatanService.delete(deleteJurnalTarget.id);
            addToast('success', 'Jurnal pengajian berhasil dihapus');
            setDeleteJurnalTarget(null);
            fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menghapus jurnal'));
        } finally {
            setDeleteJurnalLoading(false);
        }
    };

    const fetchData = useCallback(async (periodeOverride?: string) => {
        setLoading(true);
        const periodeParam = periodeOverride !== undefined ? periodeOverride : selectedPeriodeId;
        try {
            const pRes = await kelasService.getProgress(kelasId, periodeParam ? { periode_id: periodeParam } : undefined).catch(() => ({ data: { guru: [], kitab: [] } }));
            const resolvedPeriodeId = periodeParam || (pRes?.data?.active_periode?.id ? String(pRes.data.active_periode.id) : '');
            if (!periodeParam && resolvedPeriodeId) {
                setSelectedPeriodeId(resolvedPeriodeId);
            }

            const [kRes, skRes, gRes, ktRes, abRes, jrRes, sRes, klRes, lrRes, jmRes, tbRes] = await Promise.all([
                kelasService.getById(kelasId).catch(() => ({ data: null })),
                kelasService.getSantri(kelasId, resolvedPeriodeId ? { periode_id: resolvedPeriodeId } : undefined).catch(() => ({ data: [] })),
                kelasService.getGuru(kelasId, resolvedPeriodeId ? { periode_id: resolvedPeriodeId } : undefined).catch(() => ({ data: [] })),
                kelasService.getKitab(kelasId).catch(() => ({ data: [] })),
                absensiService.getAll({ kelas_id: String(kelasId), ...(resolvedPeriodeId ? { periode_id: resolvedPeriodeId } : {}), limit: 500 }).catch(() => ({ data: [] })),
                kegiatanService.getAll({ kelas_id: String(kelasId), ...(resolvedPeriodeId ? { periode_id: resolvedPeriodeId } : {}), limit: 10 }).catch(() => ({ data: [] })),
                sesiService.getAll().catch(() => ({ data: [] })),
                kalenderService.getAll().catch(() => ({ data: [] })),
                liburRutinService.getAll().catch(() => ({ data: [] })),
                kelasService.getJadwalMengajar(kelasId, resolvedPeriodeId ? { periode_id: resolvedPeriodeId } : undefined).catch(() => ({ data: [] })),
                kelasService.getTerobosan(kelasId, resolvedPeriodeId ? { periode_id: resolvedPeriodeId } : undefined).catch(() => ({ data: [] }))
            ]);

            setKelasData(kRes?.data || null);
            setSantriInKelas(skRes?.data || []);
            setGuruInKelas(gRes?.data || []);
            setKitabInKelas(ktRes?.data || []);
            setAbsensiHistory(abRes?.data || []);
            setJurnalHistory(jrRes?.data || []);
            setProgressData(pRes?.data || { guru: [], kitab: [] });
            setSesiList(sRes?.data || []);
            setKalenderList(klRes?.data || []);
            setLiburRutinList(lrRes?.data || []);
            setJadwalMengajarList(jmRes?.data || []);
            setTerobosanList(tbRes?.data || []);

            if (sRes?.data && sRes.data.length > 0) {
                setGuruForm(f => ({ ...f, start_sesi_id: sRes.data[0].id, target_sesi_id: sRes.data[sRes.data.length - 1].id }));
                setKitabForm(f => ({ ...f, start_sesi_id: sRes.data[0].id, target_sesi_id: sRes.data[sRes.data.length - 1].id }));
                setJadwalForm(f => ({ ...f, sesi_id: f.sesi_id || sRes.data[0].id }));
                setTerobosanForm(f => ({ ...f, sesi_id: f.sesi_id || sRes.data[0].id }));
            }
        } catch (err: unknown) {
            addToast('error', 'Gagal memuat detail kelas: ' + getErrorMessage(err, 'Error Unknown'));
        } finally {
            setLoading(false);
        }
    }, [kelasId, selectedPeriodeId, addToast]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Hardware back button support: close modal first, then return to hub menu (1 step at a time)
    useEffect(() => {
        if (activeTab === 'overview') return;

        window.history.pushState({ tab: activeTab }, '');
        let active = true;

        const handlePopState = () => {
            const win = window as WindowWithModalFlags;
            if (win.__albanaClosingModal) {
                win.__albanaClosingModal = false;
                return;
            }
            if (win.__albanaModalJustPopped) {
                win.__albanaModalJustPopped = false;
                return;
            }
            active = false;
            setActiveTab('overview');
        };

        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
            if (active && window.history.state?.tab === activeTab) {
                window.history.back();
            }
        };
    }, [activeTab]);

    // Handle Adds
    const handleAddSantri = async () => {
        if (selectedSantri.length === 0) return;
        setSubmitting(true);
        try {
            const pid = selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined;
            await kelasService.addSantri(kelasId, selectedSantri, pid);
            addToast('success', 'Santri berhasil didaftarkan ke periode ini');
            setIsSantriModalOpen(false);
            setSelectedSantri([]);
            await fetchData();
        } catch { addToast('error', 'Gagal menambahkan santri'); }
        finally { setSubmitting(false); }
    };

    const handleAddGuru = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            const payload = {
                ...guruForm,
                kitab_id: parseInt(String(guruForm.kitab_id)) || 0,
                jilid: parseInt(String(guruForm.jilid)) || 0,
                start_page: parseInt(guruForm.start_page) || 0,
                end_page: parseInt(guruForm.end_page) || 0,
                start_sesi_id: parseInt(String(guruForm.start_sesi_id)) || 0,
                target_sesi_id: parseInt(String(guruForm.target_sesi_id)) || 0,
                periode_id: parseInt(String(guruForm.periode_id)) || undefined
            };
            if (editingGuruId) {
                await kelasService.updateGuru(kelasId, editingGuruId, payload);
                addToast('success', 'Target guru berhasil diperbarui');
            } else {
                await kelasService.addGuru(kelasId, payload);
                addToast('success', 'Target guru berhasil dikonfigurasi');
            }
            setIsGuruModalOpen(false);
            setEditingGuruId(null);
            await fetchData();
        } catch { addToast('error', editingGuruId ? 'Gagal memperbarui target guru' : 'Gagal mengkonfigurasi guru'); }
        finally { setSubmitting(false); }
    };

    const handleAddKitab = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            await kelasService.addKitab(kelasId, {
                ...kitabForm,
                kitab_id: parseInt(String(kitabForm.kitab_id)) || 0,
                total_halaman: parseInt(String(kitabForm.total_halaman)) || 0,
                tahun: parseInt(String(kitabForm.tahun)) || new Date().getFullYear(),
                status: kitabForm.status,
                start_sesi_id: parseInt(String(kitabForm.start_sesi_id)) || undefined,
                target_sesi_id: parseInt(String(kitabForm.target_sesi_id)) || undefined
            });
            addToast('success', 'Materi berhasil ditambahkan');
            setIsKitabModalOpen(false);
            await fetchData();
        } catch { addToast('error', 'Gagal menambahkan materi'); }
        finally { setSubmitting(false); }
    };

    const handleAddAgenda = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            await kalenderService.create({
                tanggal: agendaForm.tanggal,
                status: agendaForm.status as 'aktif' | 'libur',
                keterangan: agendaForm.keterangan,
                sesi_id: agendaForm.sesi_id ? parseInt(agendaForm.sesi_id) : null
            });
            addToast('success', 'Agenda berhasil disimpan');
            setIsAgendaModalOpen(false);
            await fetchData();
        } catch (err: unknown) { addToast('error', getErrorMessage(err, 'Gagal menyimpan agenda')); }
        finally { setSubmitting(false); }
    };

    const handleUpdateSesi = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            if (sesiForm.id) {
                await sesiService.update(sesiForm.id, sesiForm);
                addToast('success', 'Sesi berhasil diperbarui');
            } else {
                await sesiService.create(sesiForm);
                addToast('success', 'Sesi berhasil dibuat');
            }
            setIsSesiEditModalOpen(false);
            fetchData();
        } catch { addToast('error', 'Gagal menyimpan sesi'); }
        finally { setSubmitting(false); }
    };

    const handleAddLiburRutin = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            const payload = {
                hari: Number(liburRutinForm.hari),
                minggu_ke: Number(liburRutinForm.minggu_ke),
                sesi_ids: liburRutinForm.sesi_ids.length > 0 ? liburRutinForm.sesi_ids : null,
                status: 'libur',
                keterangan: liburRutinForm.keterangan
            };
            
            await liburRutinService.create(payload);
            
            addToast('success', 'Libur rutin berhasil ditambahkan');
            setIsLiburRutinModalOpen(false);
            await fetchData();
        } catch (err: unknown) {
            addToast('error', getErrorMessage(err, 'Gagal menyimpan libur rutin'));
        }
        finally { setSubmitting(false); }
    };

    const handleDeleteLiburRutin = async (idLibur: number) => {
        if (!confirm('Hapus libur rutin ini?')) return;
        try {
            await liburRutinService.delete(idLibur);
            addToast('success', 'Libur rutin dihapus');
            fetchData();
        } catch { addToast('error', 'Gagal menghapus libur rutin'); }
    };

    // Deletes
    const handleDeleteSantri = async (santriId: number, nama: string) => {
        if (!confirm(`Keluarkan ${nama} dari kelas ini?`)) return;
        try {
            await kelasService.deleteSantri(kelasId, santriId, selectedPeriodeId || undefined);
            addToast('success', 'Santri dikeluarkan dari periode ini');
            fetchData();
        } catch { addToast('error', 'Gagal mengeluarkan santri'); }
    };

    const handleDeleteGuru = async (mappingId: number) => {
        if (!confirm('Hapus target pengajaran guru ini?')) return;
        try {
            await kelasService.deleteGuru(kelasId, mappingId);
            addToast('success', 'Target guru dihapus');
            fetchData();
        } catch { addToast('error', 'Gagal menghapus'); }
    };

    const handleToggleKitabStatus = async (mappingId: number, currentStatus?: string) => {
        const nextStatus = currentStatus === 'arsip' ? 'aktif' : 'arsip';
        try {
            const res = await kelasService.updateKitabStatus(kelasId, mappingId, nextStatus);
            addToast('success', res?.message || `Periode diubah menjadi ${nextStatus}`);
            fetchData();
        } catch { addToast('error', 'Gagal mengubah status periode'); }
    };

    const handleDeleteKitab = async (mappingId: number) => {
        if (!confirm('Hapus materi dari kelas ini?')) return;
        try {
            await kelasService.deleteKitab(kelasId, mappingId);
            addToast('success', 'Materi dihapus');
            fetchData();
        } catch { addToast('error', 'Gagal menghapus'); }
    };

    const handleAddJadwal = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            const pid = selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined;
            await kelasService.addJadwalMengajar(kelasId, {
                periode_id: pid,
                tanggal: jadwalForm.tanggal,
                sesi_id: Number(jadwalForm.sesi_id),
                guru_id: Number(jadwalForm.guru_id),
                target_halaman: parseFloat(jadwalForm.target_halaman) || 0,
                catatan: jadwalForm.catatan || undefined
            });
            addToast('success', 'Jadwal mengajar berhasil disimpan');
            setIsJadwalModalOpen(false);
            await fetchData();
        } catch { addToast('error', 'Gagal menyimpan jadwal mengajar'); }
        finally { setSubmitting(false); }
    };

    const handleDeleteJadwal = async (itemId: number) => {
        if (!confirm('Hapus jadwal mengajar ini?')) return;
        try {
            await kelasService.deleteJadwalMengajar(kelasId, itemId);
            addToast('success', 'Jadwal mengajar dihapus');
            fetchData();
        } catch { addToast('error', 'Gagal menghapus jadwal'); }
    };

    const openEditTerobosanModal = async (t: TerobosanItem) => {
        const gRes = await guruService.getAll().catch(() => ({ data: [] }));
        setAvailableGuru(gRes.data || []);
        setEditingTerobosan(t);
        setTerobosanForm({
            tanggal: t.tanggal || new Date().toISOString().split('T')[0],
            sesi_id: t.sesi_id || sesiList[0]?.id || 0,
            guru_id: t.guru_id || gRes.data?.[0]?.id || 0,
            jilid: String(t.jilid ?? 1),
            hadits_dari: String(t.hadits_dari ?? ''),
            hadits_sampai: String(t.hadits_sampai ?? ''),
            keterangan: t.keterangan || ''
        });
        setIsTerobosanModalOpen(true);
    };

    const handleAddTerobosan = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setSubmitting(true);
        try {
            const pid = selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined;
            const payload = {
                periode_id: pid,
                tanggal: terobosanForm.tanggal,
                sesi_id: Number(terobosanForm.sesi_id),
                guru_id: Number(terobosanForm.guru_id) || undefined,
                jilid: Number(terobosanForm.jilid) || 1,
                hadits_dari: Number(terobosanForm.hadits_dari),
                hadits_sampai: Number(terobosanForm.hadits_sampai),
                keterangan: terobosanForm.keterangan || undefined
            };
            if (editingTerobosan) {
                await kelasService.updateTerobosan(kelasId, editingTerobosan.id, payload);
                addToast('success', 'Lembar terobosan berhasil diperbarui');
            } else {
                await kelasService.addTerobosan(kelasId, payload);
                addToast('success', 'Lembar terobosan berhasil disimpan');
            }
            setIsTerobosanModalOpen(false);
            setEditingTerobosan(null);
            setTerobosanForm(f => ({ ...f, hadits_dari: '', hadits_sampai: '', keterangan: '' }));
            await fetchData();
        } catch { addToast('error', 'Gagal menyimpan lembar terobosan'); }
        finally { setSubmitting(false); }
    };

    const handleDeleteTerobosan = async (itemId: number) => {
        if (!confirm('Hapus catatan terobosan ini?')) return;
        try {
            await kelasService.deleteTerobosan(kelasId, itemId);
            addToast('success', 'Catatan terobosan dihapus');
            fetchData();
        } catch { addToast('error', 'Gagal menghapus terobosan'); }
    };

    // Modal Helpers
    const openSantriModal = async () => {
        setIsSantriModalOpen(true);
        const res = await santriService.getAll({ status: 'aktif', limit: 200 });
        const existingIds = new Set(santriInKelas.map(s => s.id));
        setAvailableSantri(res.data.filter((s: SantriInKelasItem) => !existingIds.has(s.id)));
    };

    const openGuruModal = async (editItem?: GuruInKelasItem) => {
        const isEdit = Boolean(editItem && typeof editItem.id === 'number');
        setEditingGuruId(isEdit ? editItem.id : null);
        setIsGuruModalOpen(true);
        const [gRes, ktRes, libRes] = await Promise.all([
            guruService.getAll(),
            kelasService.getKitab(kelasId),
            kitabService.getAll({ limit: 100 })
        ]);

        const gurus = gRes.data || [];
        const kitsInClass = ktRes.data || [];
        const libs = libRes.data || [];
        setLibraryKitab(libs);
        setAvailableGuru(gurus);

        // Prefer currently selected periode (or active periode) for auto-fill
        const activePeriode =
            (selectedPeriodeId && selectedPeriodeId !== 'all'
                ? kitsInClass.find((k: KitabInKelasItem) => String(k.id) === selectedPeriodeId)
                : null) ||
            kitsInClass.find((k: KitabInKelasItem) => k.status !== 'arsip') ||
            kitsInClass[0];

        if (isEdit) {
            setGuruForm({
                guru_id: editItem.guru_id || (gurus.length > 0 ? gurus[0].id : 0),
                kitab_id: editItem.kitab_id || 0,
                jilid: editItem.jilid || 1,
                start_page: editItem.start_page != null ? String(editItem.start_page) : '1',
                end_page: editItem.end_page != null ? String(editItem.end_page) : '100',
                target_label: editItem.target_label || '',
                start_date: editItem.start_date || new Date().toISOString().split('T')[0],
                start_sesi_id: editItem.start_sesi_id || (sesiList.length > 0 ? sesiList[0].id : 0),
                target_date: editItem.target_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                target_sesi_id: editItem.target_sesi_id || (sesiList.length > 0 ? sesiList[sesiList.length - 1].id : 0),
                periode_id: editItem.periode_id || (activePeriode ? activePeriode.id : 0)
            });
            return;
        }

        const initialGuruId = gurus.length > 0 ? gurus[0].id : 0;
        const initialKitabId = activePeriode ? activePeriode.kitab_id : 0;
        const kitabData = libs.find((k: KitabLibraryItem) => k.id === initialKitabId);
        const firstJilid = kitabData?.jilid?.[0];

        setGuruForm({
            guru_id: initialGuruId,
            kitab_id: initialKitabId,
            jilid: firstJilid ? firstJilid.nomor_jilid : 1,
            start_page: firstJilid ? String(firstJilid.halaman_awal) : '1',
            end_page: firstJilid ? String(firstJilid.halaman_akhir) : '100',
            target_label: activePeriode?.keterangan || '',
            start_date: activePeriode?.start_date || new Date().toISOString().split('T')[0],
            start_sesi_id: activePeriode?.start_sesi_id || (sesiList.length > 0 ? sesiList[0].id : 0),
            target_date: activePeriode?.target_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            target_sesi_id: activePeriode?.target_sesi_id || (sesiList.length > 0 ? sesiList[sesiList.length - 1].id : 0),
            periode_id: activePeriode ? activePeriode.id : 0
        });
    };

    const calculateKitabTotalPages = (kitabId: number, kits: KitabLibraryItem[]) => {
        const kitab = kits.find(k => k.id === kitabId);
        if (!kitab || !kitab.jilid || kitab.jilid.length === 0) return '100';
        const total = kitab.jilid.reduce((acc: number, j: KitabJilidItem & { jumlah_halaman?: number }) => {
            const pages = j.jumlah_halaman || (j.halaman_akhir - j.halaman_awal + 1) || 0;
            return acc + pages;
        }, 0);
        return total > 0 ? total.toString() : '100';
    };

    const openKitabModal = async () => {
        setIsKitabModalOpen(true);
        
        // Ensure sesiList is loaded for form initialization
        let sessions = sesiList;
        if (sessions.length === 0) {
            const sRes = await sesiService.getAll();
            sessions = sRes.data || [];
            setSesiList(sessions);
        }

        const res = await kitabService.getAll({ limit: 100 });
        const kits = res.data || [];
        setLibraryKitab(kits);

        const initialKitabId = kits.length > 0 ? kits[0].id : 0;
        const initialPages = calculateKitabTotalPages(initialKitabId, kits);

        // Reset and initialize form
        setKitabForm({
            kitab_id: initialKitabId,
            total_halaman: initialPages,
            keterangan: '',
            tahun: String(new Date().getFullYear()),
            status: 'aktif',
            start_date: new Date().toISOString().split('T')[0],
            start_sesi_id: sessions.length > 0 ? sessions[0].id : 0,
            target_date: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            target_sesi_id: sessions.length > 0 ? sessions[sessions.length - 1].id : 0
        });
    };

    if (loading && !kelasData) return <div className="page-content"><LoadingSpinner fullPage /></div>;

    return (
        <div className="page-content animate-fade-in" style={kelasDetailStyles.pageContent}>
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            {/* Back to Menu Button (only shown inside sub-tabs) */}
            {activeTab !== 'overview' && (
                <div style={kelasDetailStyles.backButtonContainer}>
                    <button
                        className="btn btn-ghost"
                        onClick={() => setActiveTab('overview')}
                        style={kelasDetailStyles.backButton}
                    >
                        <ArrowLeft size={20} /> <span style={kelasDetailStyles.backButtonText}>Kembali ke Menu</span>
                    </button>
                </div>
            )}

            {/* Global Periode Selector */}
            {(progressData.periodes && progressData.periodes.length > 0) && (
                <div className="card" style={{
                    padding: '12px 16px',
                    marginBottom: 18,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: '1 1 240px', minWidth: 0 }}>
                        <Calendar size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>Periode:</span>
                        <select
                            className="form-input"
                            style={{ width: 'auto', maxWidth: '100%', minWidth: 0, flex: '1 1 180px', minHeight: 40, padding: '6px 12px', fontSize: 13, fontWeight: 600 }}
                            value={selectedPeriodeId}
                            onChange={(e) => {
                                const val = e.target.value;
                                setSelectedPeriodeId(val);
                                fetchData(val);
                            }}
                        >
                            {progressData.periodes.map((p: PeriodeProgress) => {
                                const yr = p.tahun || (p.start_date ? p.start_date.slice(0, 4) : '');
                                const shortTitle = p.keterangan || (p.nama_kitab || '').replace(/\s*\(.*?\)/g, '').trim();
                                return (
                                    <option key={p.id} value={String(p.id)}>
                                        {yr ? `${yr} · ` : ''}{shortTitle}{p.status === 'arsip' ? ' (Arsip)' : ''}
                                    </option>
                                );
                            })}
                            <option value="all">Semua Periode</option>
                        </select>
                    </div>
                    {progressData.active_periode && (
                        <Badge variant={progressData.active_periode.status === 'arsip' ? 'warning' : 'success'}>
                            {progressData.active_periode.status === 'arsip' ? 'Arsip' : 'Periode Aktif'} · {progressData.active_periode.tahun || (progressData.active_periode.start_date ? progressData.active_periode.start_date.slice(0, 4) : '-')}
                        </Badge>
                    )}
                </div>
            )}

            {/* Overview Hub (Grid of Cards with Glowing Icons) */}
            {activeTab === 'overview' ? (
                <div className="animate-fade-in">
                    <div className="hub-grid" style={kelasDetailStyles.hubGrid}>
                    <HubCardPremium
                        icon={<Users size={28} />}
                        glowColor="rgba(59, 130, 246, 0.4)"
                        iconBg="linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
                        title="Daftar Santri"
                        badge={`${santriInKelas.length}`}
                        footerText="Buka Daftar"
                        onClick={() => setActiveTab('santri')}
                    />
                    <HubCardPremium
                        icon={<BarChart3 size={28} />}
                        glowColor="rgba(16, 185, 129, 0.4)"
                        iconBg="linear-gradient(135deg, #10b981 0%, #059669 100%)"
                        title="Progres Capaian"
                        badge={progressData.guru.length > 0 ? `${progressData.guru.length}` : undefined}
                        footerText="Lihat Progres"
                        onClick={() => setActiveTab('progres_guru')}
                    />
                    <HubCardPremium
                        icon={<ClipboardList size={28} />}
                        glowColor="rgba(245, 158, 11, 0.4)"
                        iconBg="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
                        title="Absensi Santri"
                        badge={absensiHistory.length > 0 ? `${new Set(absensiHistory.map((a: AbsensiHistoryItem) => `${a.tanggal}__${a.sesi_id ?? a.nama_sesi}`)).size} Sesi` : undefined}
                        footerText={(isAdmin || isGuru) ? "Kelola Absen" : "Lihat Kehadiran"}
                        onClick={() => setActiveTab('absensi')}
                    />
                    <HubCardPremium
                        icon={<BookMarkedIcon size={28} />}
                        glowColor="rgba(20, 184, 166, 0.4)"
                        iconBg="linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)"
                        title="Jurnal Pengajian"
                        badge={jurnalHistory.length > 0 ? `${jurnalHistory.length}` : undefined}
                        footerText="Buka Jurnal"
                        onClick={() => setActiveTab('jurnal')}
                    />
                    <HubCardPremium
                        icon={<TrendingUp size={28} />}
                        glowColor="rgba(139, 92, 246, 0.4)"
                        iconBg="linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)"
                        title="Progres Materi"
                        badge={kitabInKelas.length > 0 ? `${kitabInKelas.length}` : undefined}
                        footerText="Detail Materi"
                        onClick={() => setActiveTab('progres_materi')}
                    />
                    {isAdmin && (
                        <>
                            <HubCardPremium
                                icon={<GraduationCap size={28} />}
                                glowColor="rgba(236, 72, 153, 0.4)"
                                iconBg="linear-gradient(135deg, #ec4899 0%, #db2777 100%)"
                                title="Pengaturan Guru"
                                badge={`${guruInKelas.length}`}
                                footerText="Konfigurasi"
                                onClick={() => setActiveTab('guru')}
                            />
                            <HubCardPremium
                                icon={<BookOpen size={28} />}
                                glowColor="rgba(251, 146, 60, 0.4)"
                                iconBg="linear-gradient(135deg, #fb923c 0%, #ea580c 100%)"
                                title="Materi Pengajian"
                                badge={`${kitabInKelas.length}`}
                                footerText="Atur Kitab"
                                onClick={() => setActiveTab('kitab')}
                            />
                        </>
                    )}
                    {(isAdmin || isGuru) && (
                        <>
                            <HubCardPremium
                                icon={<Calendar size={24} />}
                                glowColor="rgba(6, 182, 212, 0.4)"
                                iconBg="linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)"
                                title="Sesi & Kalender Akademik"
                                badge={`${sesiList.length} Sesi`}
                                footerText="Buka Sesi"
                                onClick={() => setActiveTab('sesi_kalender')}
                            />
                            <HubCardPremium
                                icon={<Target size={24} />}
                                glowColor="rgba(16, 185, 129, 0.4)"
                                iconBg="linear-gradient(135deg, #10b981 0%, #059669 100%)"
                                title="Target Harian"
                                footerText="Lihat Proyeksi"
                                onClick={() => navigate(`/dashboard/kelas/${kelasId}/target-harian`)}
                            />
                        </>
                    )}
                    </div>
                </div>
            ) : (
                /* Detail Section View with Premium Animations */
                <div className="animate-fade-in" style={kelasDetailStyles.detailSection}>
                    <div style={kelasDetailStyles.sectionHeader}>
                        <div style={kelasDetailStyles.sectionIconWrapper}>
                            {activeTab === 'santri' && <Users size={22} />}
                            {activeTab === 'progres_guru' && <BarChart3 size={22} />}
                            {activeTab === 'absensi' && <ClipboardList size={22} />}
                            {activeTab === 'jurnal' && <BookMarkedIcon size={22} />}
                            {activeTab === 'guru' && <GraduationCap size={22} />}
                            {activeTab === 'kitab' && <BookOpen size={22} />}
                            {activeTab === 'sesi_kalender' && <Clock size={22} />}
                            {activeTab === 'progres_materi' && <TrendingUp size={22} />}
                            {activeTab === 'jadwal_mengajar' && <Calendar size={22} />}
                            {activeTab === 'terobosan' && <BookMarkedIcon size={22} />}
                        </div>
                        <h2 style={kelasDetailStyles.sectionTitle}>
                            {activeTab === 'santri' ? 'Daftar Santri' :
                             activeTab === 'progres_guru' ? 'Progres Capaian Guru' :
                             activeTab === 'progres_materi' ? 'Progres Materi Kitab' :
                             activeTab === 'sesi_kalender' ? 'Sesi & Kalender Akademik' :
                             activeTab === 'guru' ? 'Pengaturan Guru' :
                             activeTab === 'kitab' ? 'Materi Pengajian' :
                             activeTab === 'jadwal_mengajar' ? 'Jadwal Mengajar' :
                             activeTab === 'terobosan' ? 'Lembar Terobosan' :
                             activeTab.replace('_', ' ')}
                        </h2>
                    </div>

                    {/* SANTRI SECTION */}
                    {activeTab === 'santri' && (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                                <p style={kelasDetailStyles.sectionDescription}>{santriInKelas.length} santri aktif</p>
                                {isAdmin && (
                                    <button
                                        className="btn btn-primary"
                                        onClick={openSantriModal}
                                        style={kelasDetailStyles.addButton}
                                    >
                                        <Plus size={18} /> Tambah Santri
                                    </button>
                                )}
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <input
                                    type="search"
                                    className="form-input"
                                    placeholder="Cari nama atau daerah santri..."
                                    value={santriSearch}
                                    onChange={e => setSantriSearch(e.target.value)}
                                />
                            </div>

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 265px), 1fr))',
                                gap: 16
                            }}>
                                {santriInKelas.filter((s: SantriInKelasItem) =>
                                    !santriSearch.trim() ||
                                    s.nama?.toLowerCase().includes(santriSearch.toLowerCase()) ||
                                    s.daerah?.toLowerCase().includes(santriSearch.toLowerCase()) ||
                                    s.desa?.toLowerCase().includes(santriSearch.toLowerCase())
                                ).length === 0 ? (
                                    <div className="card" style={{ ...kelasDetailStyles.emptyState, gridColumn: '1 / -1' }}>
                                        <Users size={48} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                        <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>
                                            {santriSearch ? 'Santri tidak ditemukan.' : 'Belum ada santri di periode ini.'}
                                        </p>
                                    </div>
                                ) : (
                                    santriInKelas
                                        .filter((s: SantriInKelasItem) =>
                                            !santriSearch.trim() ||
                                            s.nama?.toLowerCase().includes(santriSearch.toLowerCase()) ||
                                            s.daerah?.toLowerCase().includes(santriSearch.toLowerCase()) ||
                                            s.desa?.toLowerCase().includes(santriSearch.toLowerCase())
                                        )
                                        .map((s: SantriInKelasItem, idx: number) => {
                                            let p: Record<string, string | undefined> = {};
                                            try {
                                                p = typeof s.profil_lengkap === 'string'
                                                    ? (JSON.parse(s.profil_lengkap) as Record<string, string | undefined>) || {}
                                                    : ((s.profil_lengkap as Record<string, string | undefined>) || {});
                                            } catch {
                                                p = {};
                                            }
                                            const asal = [s.desa !== '-' ? s.desa : '', s.daerah !== '-' ? s.daerah : ''].filter(Boolean).join(', ') || '-';
                                            const tglLahir = s.tanggal_lahir && s.tanggal_lahir !== '-' ? String(s.tanggal_lahir).split('T')[0] : '';
                                            const ttl = [p.tempat_lahir, tglLahir].filter(Boolean).join(', ') || '-';
                                            const kontak = s.no_hp_santri || (s.nomor_whatsapp && s.nomor_whatsapp !== '-' ? s.nomor_whatsapp : '') || s.no_hp_wali || '-';
                                            const wali = s.wali && s.wali !== '-' ? s.wali : (p.nama_ayah || p.nama_ibu || '-');

                                            const canViewSantriDetail = isAdmin || isGuru || s.user_id === user?.id;

                                            return (
                                        <div
                                            key={s.id}
                                            className="card"
                                            onClick={() => { if (canViewSantriDetail) setDetailSantri(s); }}
                                            style={{
                                                padding: 0,
                                                borderRadius: '18px',
                                                background: 'var(--surface)',
                                                border: '1px solid var(--border)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                overflow: 'hidden',
                                                cursor: canViewSantriDetail ? 'pointer' : 'default',
                                                animationDelay: `${idx * 0.03}s`
                                            }}
                                        >
                                            {/* Photo Header Banner */}
                                            <div style={{ position: 'relative', width: '100%', height: 230, background: 'var(--surface-hover)', overflow: 'hidden' }}>
                                                <SantriAvatar santri={s} size={110} width="100%" height="100%" borderRadius={0} objectFit="contain" objectPosition="center" />

                                                <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                                    <Badge variant={s.status === 'aktif' ? 'success' : s.status === 'lulus' ? 'info' : 'error'}>
                                                        {String(s.status || 'aktif').toUpperCase()}
                                                    </Badge>
                                                </div>

                                                {isAdmin && (
                                                    <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }}>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setEditSantriTarget(s);
                                                            }}
                                                            title="Edit data & berkas santri"
                                                            aria-label={`Edit ${s.nama}`}
                                                            style={{
                                                                width: 36, height: 36, borderRadius: 10,
                                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                background: 'var(--surface)', color: 'var(--primary)',
                                                                border: '1px solid var(--border)', boxShadow: 'var(--shadow-xs)'
                                                            }}
                                                        >
                                                            <Edit size={15} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDeleteSantri(s.id, s.nama);
                                                            }}
                                                            title="Keluarkan dari periode ini"
                                                            aria-label={`Keluarkan ${s.nama} dari periode`}
                                                            style={{
                                                                width: 36, height: 36, borderRadius: 10,
                                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                background: 'var(--surface)', color: 'var(--danger)',
                                                                border: '1px solid var(--border)', boxShadow: 'var(--shadow-xs)'
                                                            }}
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Card Body */}
                                            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                                                <div>
                                                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3, wordBreak: 'break-word' }}>
                                                        {s.nama || '-'}
                                                    </div>
                                                    {p.nama_panggilan && (
                                                        <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>
                                                            Panggilan: {p.nama_panggilan}
                                                        </div>
                                                    )}
                                                </div>

                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                                    gap: 8,
                                                    padding: '10px 12px',
                                                    borderRadius: 12,
                                                    background: 'var(--surface-hover)',
                                                    border: '1px solid var(--border-light)',
                                                    fontSize: 12
                                                }}>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Asal Daerah</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-word' }}>{asal}</div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Wali</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)', wordBreak: 'break-word' }}>{wali}</div>
                                                    </div>
                                                    <div style={{ gridColumn: '1 / -1' }}>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>TTL &amp; Kontak</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)', wordBreak: 'break-word' }}>
                                                            {ttl}{kontak !== '-' ? ` · ${kontak}` : ''}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        );
                                        })
                                )}
                            </div>
                        </div>
                    )}

                    {/* PROGRES GURU SECTION */}
                    {activeTab === 'progres_guru' && (() => {
                        const enriched = progressData.guru.map((g: GuruInKelasItem) => {
                            const start = g.start_page || 0;
                            const end = g.end_page || 0;
                            const last = g.last_page ?? start;
                            const targetShould = g.target_page_should ?? start;
                            const totalRange = end - start;
                            const rawPercent = totalRange > 0 ? ((last - start) / totalRange) * 100 : 0;
                            const targetPercent = totalRange > 0 ? ((targetShould - start) / totalRange) * 100 : 0;
                            const percent = Math.min(100, Math.max(0, rawPercent));
                            const tPercent = Math.min(100, Math.max(0, targetPercent));
                            const isBehind = percent < tPercent - 2;
                            const diffPages = Math.max(0, Math.round(targetShould - last));
                            return { ...g, last, targetShould, percent, tPercent, isBehind, diffPages };
                        });
                        const onTrackCount = enriched.filter((g) => !g.isBehind).length;
                        const behindCount = enriched.filter((g) => g.isBehind).length;
                        const filteredGuru = enriched.filter((g) =>
                            progresFilter === 'all' ? true : progresFilter === 'ontrack' ? !g.isBehind : g.isBehind
                        );

                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div className="card" style={{ ...kelasDetailStyles.progresCard, padding: '20px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                                <div style={kelasDetailStyles.progresHeader}>
                                    <div>
                                        <h3 style={kelasDetailStyles.progresTitle}>Capaian Pengajaran</h3>
                                        <p style={kelasDetailStyles.progresDescription}>Monitor progres pengajaran guru dibanding target harian</p>
                                    </div>
                                    {progressData.current_sesi && (
                                        <div style={kelasDetailStyles.sesiBadge}>
                                            <Clock size={14} />
                                            <span>Sesi: {progressData.current_sesi.nama_sesi}</span>
                                        </div>
                                    )}
                                </div>

                                {enriched.length > 0 && (
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                            {[
                                                { id: 'all' as const, label: `Semua (${enriched.length})` },
                                                { id: 'ontrack' as const, label: `On Track (${onTrackCount})` },
                                                { id: 'behind' as const, label: `Tertinggal (${behindCount})` },
                                            ].map(f => {
                                                const active = progresFilter === f.id;
                                                return (
                                                    <button
                                                        key={f.id}
                                                        type="button"
                                                        onClick={() => setProgresFilter(f.id)}
                                                        style={{
                                                            padding: '7px 14px',
                                                            minHeight: 38,
                                                            borderRadius: 999,
                                                            fontSize: 12.5,
                                                            fontWeight: active ? 700 : 600,
                                                            background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                                            color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                                            border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                                            transition: 'var(--transition)'
                                                        }}
                                                    >
                                                        {f.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                <div style={kelasDetailStyles.progresGrid}>
                                    {filteredGuru.length === 0 ? (
                                        <p style={kelasDetailStyles.emptyText}>
                                            {enriched.length === 0 ? 'Belum ada data progres guru.' : 'Tidak ada guru pada filter ini.'}
                                        </p>
                                    ) : (
                                        filteredGuru.map((g, idx: number) => (
                                            <div key={g.id} className="card" style={{
                                                ...kelasDetailStyles.progresItemCard,
                                                padding: '18px',
                                                borderRadius: '18px',
                                                background: 'var(--surface)',
                                                border: '1px solid var(--border)',
                                                animationDelay: `${idx * 0.06}s`
                                            }}>
                                                <div style={{ ...kelasDetailStyles.progresItemHeader, flexWrap: 'wrap', gap: 10 }}>
                                                    <div style={{ ...kelasDetailStyles.progresTeacherInfo, minWidth: 0, flex: '1 1 180px' }}>
                                                        <div style={{ ...kelasDetailStyles.teacherAvatar, flexShrink: 0 }}>
                                                            <GraduationCap size={20} />
                                                        </div>
                                                        <div style={{ minWidth: 0, flex: 1 }}>
                                                            <div style={{ ...kelasDetailStyles.teacherName, wordBreak: 'break-word' }}>{g.nama_guru}</div>
                                                            <div style={{ ...kelasDetailStyles.teacherKitab, wordBreak: 'break-word' }}>
                                                                {g.nama_kitab || 'Materi'}{g.jilid ? ` · Jilid ${g.jilid}` : ''}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {g.isBehind ? (
                                                        <Badge variant="error" style={kelasDetailStyles.behindBadge}>
                                                            <Zap size={12} /> {g.diffPages > 0 ? `-${g.diffPages} hlm` : 'Tertinggal'}
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="success" style={kelasDetailStyles.behindBadge}>
                                                            <CheckCircle2 size={12} /> On Track
                                                        </Badge>
                                                    )}
                                                </div>

                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: 12.5 }}>
                                                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                                                        Rentang: Hal. {g.start_page}–{g.end_page}
                                                    </span>
                                                    <span style={{ fontWeight: 800, color: g.isBehind ? '#dc2626' : 'var(--primary)' }}>
                                                        {Math.round(g.percent)}%
                                                    </span>
                                                </div>

                                                <div style={kelasDetailStyles.progressTrackContainer}>
                                                    <div style={kelasDetailStyles.progressTrack}>
                                                        <div style={{
                                                            ...kelasDetailStyles.progressFill,
                                                            width: `${g.percent}%`,
                                                            background: g.isBehind
                                                                ? 'linear-gradient(90deg, #ef4444 0%, #f87171 100%)'
                                                                : 'linear-gradient(90deg, var(--primary) 0%, var(--primary-light) 100%)',
                                                            boxShadow: 'none'
                                                        }} />
                                                        <div
                                                            title={`Target saat ini: Hal. ${g.targetShould}`}
                                                            style={{
                                                                ...kelasDetailStyles.targetMarker,
                                                                left: `${g.tPercent}%`
                                                            }}
                                                        >
                                                            <Target size={14} />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div style={kelasDetailStyles.progressStats}>
                                                    <div style={kelasDetailStyles.statReal}>
                                                        <span style={kelasDetailStyles.statLabel}>Capaian Riil</span>
                                                        <span style={{
                                                            ...kelasDetailStyles.statValue,
                                                            color: g.isBehind ? '#dc2626' : 'var(--text-primary)'
                                                        }}>
                                                            Hal. {g.last}
                                                        </span>
                                                    </div>
                                                    <div style={kelasDetailStyles.statTarget}>
                                                        <span style={kelasDetailStyles.statLabel}>Target Ideal</span>
                                                        <span style={kelasDetailStyles.statValueTarget}>
                                                            Hal. {g.targetShould}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                        );
                    })()}

                    {/* PROGRES MATERI SECTION */}
                    {activeTab === 'progres_materi' && (() => {
                        const formatShortDate = (iso?: string) => {
                            if (!iso) return '-';
                            const d = new Date(iso + 'T00:00:00');
                            if (isNaN(d.getTime())) return iso;
                            return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
                        };

                        const enrichedKitab = [...progressData.kitab]
                            .map((k: KitabInKelasItem) => {
                                const totalHal = k.total_halaman || 0;
                                const currentHal = k.current_page || 0;
                                const targetHal = k.target_page_should || 0;
                                const remainingHal = Math.max(0, totalHal - currentHal);
                                const percent = totalHal ? Math.min(100, (currentHal / totalHal) * 100) : 0;
                                const targetPercent = totalHal ? Math.min(100, (targetHal / totalHal) * 100) : 0;
                                const isCompleted = totalHal > 0 && currentHal >= totalHal;
                                const isBehind = !isCompleted && percent < targetPercent - 1;
                                const diffPages = Math.max(0, Math.round(targetHal - currentHal));
                                const aheadPages = Math.max(0, Math.round(currentHal - targetHal));
                                const jilidBreakdown = progressData.guru
                                    .filter((g: GuruInKelasItem) => g.kitab_id === k.kitab_id && g.jilid)
                                    .sort((a: GuruInKelasItem, b: GuruInKelasItem) => (a.jilid || 0) - (b.jilid || 0));
                                return {
                                    ...k,
                                    totalHal,
                                    currentHal,
                                    targetHal,
                                    remainingHal,
                                    percent,
                                    targetPercent,
                                    isCompleted,
                                    isBehind,
                                    diffPages,
                                    aheadPages,
                                    jilidBreakdown
                                };
                            })
                            .sort((a, b) => b.percent - a.percent);

                        const activeCount = enrichedKitab.filter(k => k.currentHal > 0).length;
                        const onTrackCount = enrichedKitab.filter(k => !k.isBehind).length;
                        const behindCount = enrichedKitab.filter(k => k.isBehind).length;
                        const totalReadPages = enrichedKitab.reduce((acc, k) => acc + k.currentHal, 0);
                        const totalTargetPages = enrichedKitab.reduce((acc, k) => acc + k.totalHal, 0);

                        const filteredKitab = enrichedKitab.filter(k => {
                            if (materiFilter === 'active') return k.currentHal > 0;
                            if (materiFilter === 'ontrack') return !k.isBehind;
                            if (materiFilter === 'behind') return k.isBehind;
                            return true;
                        });

                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div className="card" style={{ ...kelasDetailStyles.progresCard, padding: '20px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                                <div style={kelasDetailStyles.progresHeader}>
                                    <div>
                                        <h3 style={kelasDetailStyles.progresTitle}>Progres Materi Kitab</h3>
                                        <p style={kelasDetailStyles.progresDescription}>Pantau capaian halaman kitab dan rincian progres per jilid dibanding target khatam</p>
                                    </div>
                                    {progressData.current_sesi && (
                                        <div style={kelasDetailStyles.sesiBadge}>
                                            <Clock size={14} />
                                            <span>Sesi: {progressData.current_sesi.nama_sesi}</span>
                                        </div>
                                    )}
                                </div>

                                {enrichedKitab.length > 0 && (
                                    <>
                                        <div style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
                                            gap: 10,
                                            marginBottom: 18
                                        }}>
                                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Total Kitab</div>
                                                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{enrichedKitab.length}</div>
                                            </div>
                                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Total Halaman Terbaca</div>
                                                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                                                    {totalReadPages.toLocaleString('id-ID')} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>/ {totalTargetPages.toLocaleString('id-ID')}</span>
                                                </div>
                                            </div>
                                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Status Target</div>
                                                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4, color: 'var(--text-primary)' }}>
                                                    <span style={{ color: 'var(--primary)' }}>{onTrackCount} On Track</span>
                                                    {behindCount > 0 && <span style={{ color: 'var(--danger)' }}> · {behindCount} Tertinggal</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
                                            {[
                                                { id: 'all' as const, label: `Semua (${enrichedKitab.length})` },
                                                { id: 'active' as const, label: `Berjalan (${activeCount})` },
                                                { id: 'ontrack' as const, label: `On Track (${onTrackCount})` },
                                                { id: 'behind' as const, label: `Tertinggal (${behindCount})` },
                                            ].map(f => {
                                                const active = materiFilter === f.id;
                                                return (
                                                    <button
                                                        key={f.id}
                                                        type="button"
                                                        onClick={() => setMateriFilter(f.id)}
                                                        style={{
                                                            padding: '8px 14px',
                                                            minHeight: 44,
                                                            borderRadius: 999,
                                                            fontSize: 12.5,
                                                            fontWeight: active ? 700 : 600,
                                                            background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                                            color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                                            border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                                            transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        {f.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    {filteredKitab.length === 0 ? (
                                        <div style={kelasDetailStyles.emptyState}>
                                            <BookOpen size={44} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                            <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>
                                                {enrichedKitab.length === 0 ? 'Belum ada materi pelajaran yang dipantau.' : 'Tidak ada kitab pada filter ini.'}
                                            </p>
                                        </div>
                                    ) : (
                                        filteredKitab.map((k, idx: number) => (
                                            <div key={k.id} style={{
                                                padding: '18px',
                                                borderRadius: '18px',
                                                background: 'var(--surface)',
                                                border: '1px solid var(--border)',
                                                animationDelay: `${idx * 0.05}s`
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 220px' }}>
                                                        <div style={{
                                                            width: 44, height: 44, borderRadius: 12,
                                                            background: 'var(--primary-glow)',
                                                            color: 'var(--primary)',
                                                            border: '1px solid var(--border)',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                                        }}>
                                                            <BookOpen size={20} />
                                                        </div>
                                                        <div style={{ minWidth: 0 }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: 'var(--text-primary)', wordBreak: 'break-word' }}>{k.nama_kitab}</h3>
                                                                {k.keterangan && (
                                                                    <span style={{
                                                                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                                                                        background: 'var(--surface-hover)', border: '1px solid var(--border-light)', color: 'var(--text-secondary)'
                                                                    }}>
                                                                        {k.keterangan}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div style={{ ...kelasDetailStyles.materiMeta, flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                                                                <span>{k.currentHal.toLocaleString('id-ID')} / {k.totalHal.toLocaleString('id-ID')} hal</span>
                                                                <span style={kelasDetailStyles.metaDot}>·</span>
                                                                <span>Sisa {k.remainingHal.toLocaleString('id-ID')} hal</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto', flexShrink: 0 }}>
                                                        {k.isCompleted ? (
                                                            <Badge variant="success">
                                                                <CheckCircle2 size={12} /> Khatam
                                                            </Badge>
                                                        ) : k.isBehind ? (
                                                            <Badge variant="error">
                                                                <Zap size={12} /> {k.diffPages > 0 ? `-${k.diffPages} hlm` : 'Tertinggal'}
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="success">
                                                                <CheckCircle2 size={12} /> {k.aheadPages > 0 ? `+${k.aheadPages} hlm` : 'On Track'}
                                                            </Badge>
                                                        )}
                                                        <span style={{
                                                            fontSize: 22,
                                                            fontWeight: 800,
                                                            fontVariantNumeric: 'tabular-nums',
                                                            color: k.isBehind ? 'var(--danger)' : 'var(--primary)'
                                                        }}>
                                                            {k.percent.toFixed(1)}%
                                                        </span>
                                                    </div>
                                                </div>

                                                <div style={{ marginBottom: 14 }}>
                                                    <div style={{ ...kelasDetailStyles.materiProgressTrack, height: 12, background: 'var(--border-light)', borderRadius: 999, position: 'relative' }}>
                                                        <div style={{
                                                            ...kelasDetailStyles.materiProgressFill,
                                                            width: `${k.percent}%`,
                                                            borderRadius: 999,
                                                            boxShadow: 'none',
                                                            background: k.isBehind
                                                                ? 'var(--danger)'
                                                                : 'var(--primary)'
                                                        }} />
                                                        <div
                                                            title={`Target ideal: Hal. ${k.targetHal}`}
                                                            style={{
                                                                ...kelasDetailStyles.materiTargetMarker,
                                                                left: `${k.targetPercent}%`,
                                                                color: 'var(--primary)'
                                                            }}
                                                        >
                                                            <Target size={14} />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 130px), 1fr))',
                                                    gap: 10,
                                                    padding: '12px 14px',
                                                    borderRadius: 12,
                                                    background: 'var(--surface-hover)',
                                                    border: '1px solid var(--border-light)',
                                                    fontSize: 13
                                                }}>
                                                    <div>
                                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>Capaian Saat Ini</div>
                                                        <div style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: k.isBehind ? 'var(--danger)' : 'var(--text-primary)' }}>
                                                            Hal. {k.currentHal.toLocaleString('id-ID')}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>Target Ideal</div>
                                                        <div style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: 'var(--primary)' }}>
                                                            Hal. {k.targetHal.toLocaleString('id-ID')}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>Mulai</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                                                            {formatShortDate(k.start_date)}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>Target Khatam</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                                                            {formatShortDate(k.target_date)}
                                                        </div>
                                                    </div>
                                                </div>

                                                {k.jilidBreakdown.length > 0 && (
                                                    <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border-light)' }}>
                                                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 10 }}>
                                                            Rincian per jilid
                                                        </div>
                                                        <div style={{
                                                            display: 'grid',
                                                            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
                                                            gap: 10
                                                        }}>
                                                            {k.jilidBreakdown.map((g: GuruInKelasItem) => {
                                                                const gEnd = g.end_page || 0;
                                                                const gLast = g.last_page || 0;
                                                                const gPct = gEnd > 0 ? Math.min(100, (gLast / gEnd) * 100) : 0;
                                                                const gKhatam = gEnd > 0 && gLast >= gEnd;
                                                                return (
                                                                    <div key={g.id} style={{
                                                                        padding: '10px 12px',
                                                                        borderRadius: 12,
                                                                        background: 'var(--surface-hover)',
                                                                        border: '1px solid var(--border-light)'
                                                                    }}>
                                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 6 }}>
                                                                            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                                                                                Jilid {g.jilid} · {g.nama_guru}
                                                                            </span>
                                                                            <span style={{ fontSize: 11.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: gKhatam ? 'var(--primary)' : 'var(--text-secondary)' }}>
                                                                                {gLast}/{gEnd}
                                                                            </span>
                                                                        </div>
                                                                        <div style={{ height: 6, borderRadius: 999, background: 'var(--border-light)', overflow: 'hidden' }}>
                                                                            <div style={{
                                                                                height: '100%',
                                                                                width: `${gPct}%`,
                                                                                borderRadius: 999,
                                                                                background: 'var(--primary)'
                                                                            }} />
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                        );
                    })()}

                    {/* GURU SECTION */}
                    {activeTab === 'guru' && (() => {
                        const formatDateId = (iso?: string) => {
                            if (!iso) return '-';
                            const d = new Date(iso + 'T00:00:00');
                            if (isNaN(d.getTime())) return iso;
                            return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
                        };

                        const totalPagesAssigned = guruInKelas.reduce((acc, g) => acc + Math.max(0, (g.end_page || 0) - (g.start_page || 0) + 1), 0);
                        const activePeriodeLabel = progressData.active_periode
                            ? `${progressData.active_periode.tahun || (progressData.active_periode.start_date ? progressData.active_periode.start_date.slice(0, 4) : '')} · ${progressData.active_periode.keterangan || progressData.active_periode.nama_kitab}`
                            : 'Semua Periode';

                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div className="card" style={{ ...kelasDetailStyles.progresCard, padding: '20px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                                    <div>
                                        <h3 style={kelasDetailStyles.progresTitle}>Pembagian Jilid &amp; Target Guru</h3>
                                        <p style={kelasDetailStyles.progresDescription}>
                                            Periode: <strong>{activePeriodeLabel}</strong>
                                        </p>
                                    </div>
                                    {isAdmin && (
                                        <button className="btn btn-primary" onClick={() => openGuruModal()} style={{ ...kelasDetailStyles.addButton, minHeight: 44 }}>
                                            <Plus size={18} /> Atur Target
                                        </button>
                                    )}
                                </div>

                                {guruInKelas.length > 0 && (
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
                                        gap: 10,
                                        marginBottom: 18
                                    }}>
                                        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Penugasan Aktif</div>
                                            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                                                {guruInKelas.length} Guru
                                            </div>
                                        </div>
                                        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-hover)', border: '1px solid var(--border-light)' }}>
                                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>Total Beban Halaman</div>
                                            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)', fontVariantNumeric: 'tabular-nums' }}>
                                                {totalPagesAssigned.toLocaleString('id-ID')} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>hlm</span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 14 }}>
                                    {guruInKelas.length === 0 ? (
                                        <div style={kelasDetailStyles.emptyState}>
                                            <GraduationCap size={44} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                            <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Belum ada pembagian tugas guru pada periode ini.</p>
                                        </div>
                                    ) : (
                                        guruInKelas.map((g: GuruInKelasItem, idx: number) => {
                                            const totalHlm = Math.max(0, (g.end_page || 0) - (g.start_page || 0) + 1);
                                            return (
                                            <div key={g.id} style={{
                                                padding: '16px',
                                                borderRadius: '16px',
                                                background: 'var(--surface)',
                                                border: '1px solid var(--border)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 12,
                                                animationDelay: `${idx * 0.04}s`
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                                                        <div style={{
                                                            width: 42, height: 42, borderRadius: 12,
                                                            background: 'var(--primary-glow)',
                                                            color: 'var(--primary)',
                                                            border: '1px solid var(--border)',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                                        }}>
                                                            <GraduationCap size={20} />
                                                        </div>
                                                        <div style={{ minWidth: 0, flex: 1 }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                                <span style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--text-primary)', wordBreak: 'break-word' }}>{g.nama}</span>
                                                                {g.jilid && <Badge variant="success">Jilid {g.jilid}</Badge>}
                                                            </div>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                                                                <BookOpen size={12} style={{ flexShrink: 0 }} />
                                                                <span style={{ wordBreak: 'break-word' }}>{g.nama_kitab || '-'}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {isAdmin && (
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                                            <button
                                                                type="button"
                                                                className="btn btn-ghost btn-sm"
                                                                onClick={() => openGuruModal(g)}
                                                                title="Edit penugasan"
                                                                aria-label={`Edit target ${g.nama}`}
                                                                style={{
                                                                    width: 44, height: 44, padding: 0, borderRadius: 10,
                                                                    background: 'var(--surface-hover)', color: 'var(--primary)',
                                                                    border: '1px solid var(--border-light)', flexShrink: 0
                                                                }}
                                                            >
                                                                <Edit size={16} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn btn-ghost btn-sm"
                                                                onClick={() => handleDeleteGuru(g.id)}
                                                                title="Hapus penugasan"
                                                                aria-label={`Hapus target ${g.nama}`}
                                                                style={{
                                                                    width: 44, height: 44, padding: 0, borderRadius: 10,
                                                                    background: 'var(--surface-hover)', color: 'var(--danger)',
                                                                    border: '1px solid var(--border-light)', flexShrink: 0
                                                                }}
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                                    gap: 8,
                                                    padding: '10px 12px',
                                                    borderRadius: 12,
                                                    background: 'var(--surface-hover)',
                                                    border: '1px solid var(--border-light)',
                                                    fontSize: 12.5
                                                }}>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Halaman</div>
                                                        <div style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)' }}>
                                                            {g.start_page}–{g.end_page}
                                                        </div>
                                                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{totalHlm} hlm</div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Mulai</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                                                            {formatDateId(g.start_date)}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Target</div>
                                                        <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                                                            {formatDateId(g.target_date)}
                                                        </div>
                                                    </div>
                                                </div>

                                                {g.target_label && (
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start' }}>
                                                        <Badge variant="info">{g.target_label}</Badge>
                                                    </div>
                                                )}
                                            </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                        );
                    })()}

                    {/* KITAB SECTION */}
                    {activeTab === 'kitab' && (() => {
                        const formatDateId = (iso?: string) => {
                            if (!iso) return '-';
                            const d = new Date(iso + 'T00:00:00');
                            if (isNaN(d.getTime())) return iso;
                            return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
                        };

                        const aktifCount = kitabInKelas.filter(k => k.status !== 'arsip').length;
                        const arsipCount = kitabInKelas.filter(k => k.status === 'arsip').length;
                        const filteredKurikulum = kitabInKelas.filter(k => {
                            if (kitabTabFilter === 'aktif') return k.status !== 'arsip';
                            if (kitabTabFilter === 'arsip') return k.status === 'arsip';
                            return true;
                        });

                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div className="card" style={{ ...kelasDetailStyles.progresCard, padding: '20px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                                    <div>
                                        <h3 style={kelasDetailStyles.progresTitle}>Kurikulum &amp; Periode Pengajian</h3>
                                        <p style={kelasDetailStyles.progresDescription}>Kelola daftar kitab, tahun periode, dan status aktif atau arsip</p>
                                    </div>
                                    {isAdmin && (
                                        <button className="btn btn-primary" onClick={openKitabModal} style={{ ...kelasDetailStyles.addButton, minHeight: 44 }}>
                                            <Plus size={18} /> Tambah Kitab
                                        </button>
                                    )}
                                </div>

                                {kitabInKelas.length > 0 && (
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
                                        {[
                                            { id: 'all' as const, label: `Semua (${kitabInKelas.length})` },
                                            { id: 'aktif' as const, label: `Aktif (${aktifCount})` },
                                            { id: 'arsip' as const, label: `Arsip (${arsipCount})` },
                                        ].map(f => {
                                            const active = kitabTabFilter === f.id;
                                            return (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    onClick={() => setKitabTabFilter(f.id)}
                                                    style={{
                                                        padding: '8px 14px',
                                                        minHeight: 44,
                                                        borderRadius: 999,
                                                        fontSize: 12.5,
                                                        fontWeight: active ? 700 : 600,
                                                        background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                                        color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                                        border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                                        transition: 'background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    {f.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 14 }}>
                                    {filteredKurikulum.length === 0 ? (
                                        <div style={kelasDetailStyles.emptyState}>
                                            <BookOpen size={44} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                            <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>
                                                {kitabInKelas.length === 0 ? 'Belum ada materi pelajaran.' : 'Tidak ada materi pada filter ini.'}
                                            </p>
                                        </div>
                                    ) : (
                                        filteredKurikulum.map((k: KitabInKelasItem, idx: number) => {
                                            const isArsip = k.status === 'arsip';
                                            const yr = k.tahun || (k.start_date ? k.start_date.slice(0, 4) : '-');
                                            return (
                                            <div key={k.id} style={{
                                                padding: '18px',
                                                borderRadius: '18px',
                                                background: isArsip ? 'var(--surface-hover)' : 'var(--surface)',
                                                border: isArsip ? '1px solid var(--border-light)' : '1.5px solid var(--primary)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 14,
                                                animationDelay: `${idx * 0.05}s`
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                                                        <div style={{
                                                            width: 42, height: 42, borderRadius: 12,
                                                            background: isArsip ? 'var(--surface)' : 'var(--primary-glow)',
                                                            color: isArsip ? 'var(--text-muted)' : 'var(--primary)',
                                                            border: '1px solid var(--border)',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                                                        }}>
                                                            <BookOpen size={20} />
                                                        </div>
                                                        <div style={{ minWidth: 0 }}>
                                                            <div style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                                                                {k.nama_kitab}
                                                            </div>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                                                                <Badge variant={isArsip ? 'warning' : 'success'}>
                                                                    {yr} · {isArsip ? 'Arsip' : 'Aktif'}
                                                                </Badge>
                                                                {k.keterangan && (
                                                                    <span style={{
                                                                        fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)',
                                                                        background: 'var(--surface)', border: '1px solid var(--border-light)',
                                                                        padding: '2px 8px', borderRadius: 999
                                                                    }}>
                                                                        {k.keterangan}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                                    gap: 8,
                                                    padding: '10px 12px',
                                                    borderRadius: 12,
                                                    background: isArsip ? 'var(--surface)' : 'var(--surface-hover)',
                                                    border: '1px solid var(--border-light)',
                                                    fontSize: 12.5
                                                }}>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Volume</div>
                                                        <div style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)' }}>
                                                            {(k.total_halaman || 0).toLocaleString('id-ID')} hal
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Mulai</div>
                                                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                                                            {formatDateId(k.start_date)}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>Target</div>
                                                        <div style={{ fontWeight: 700, color: isArsip ? 'var(--text-secondary)' : 'var(--primary)' }}>
                                                            {formatDateId(k.target_date)}
                                                        </div>
                                                    </div>
                                                </div>

                                                {isAdmin && (
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-sm"
                                                            onClick={() => handleToggleKitabStatus(k.id, k.status)}
                                                            style={{
                                                                fontSize: 12, fontWeight: 700, minHeight: 38, padding: '6px 12px',
                                                                borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface)'
                                                            }}
                                                        >
                                                            {isArsip ? 'Aktifkan Periode' : 'Arsipkan'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost"
                                                            onClick={() => handleDeleteKitab(k.id)}
                                                            aria-label="Hapus kitab"
                                                            style={{ ...kelasDetailStyles.deleteButton, minHeight: 38, minWidth: 38 }}
                                                        >
                                                            <Trash2 size={17} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                        );
                    })()}

                    {/* SESI & KALENDER SECTION */}
                    {activeTab === 'sesi_kalender' && (() => {
                        const now = new Date();
                        const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            {/* Sesi Management */}
                            <div style={kelasDetailStyles.sesiSection}>
                                <div style={kelasDetailStyles.sectionActionBar}>
                                    <div>
                                        <h3 style={kelasDetailStyles.sectionSubtitle}>Jadwal Sesi Pengajaran</h3>
                                        <p style={kelasDetailStyles.sectionDescription}>{sesiList.length} sesi terdaftar</p>
                                    </div>
                                    {isAdmin && (
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => {
                                                setSesiForm({ id: 0, nama_sesi: '', jam_mulai: '', jam_selesai: '', urutan: sesiList.length + 1, aktif: 1 });
                                                setIsSesiEditModalOpen(true);
                                            }}
                                            style={kelasDetailStyles.addButton}
                                        >
                                            <Plus size={18} /> Tambah Sesi
                                        </button>
                                    )}
                                </div>
                                <div style={kelasDetailStyles.sesiGrid}>
                                    {sesiList.map((s: SesiItem, idx: number) => {
                                        const isCurrent = !!s.aktif && s.jam_mulai && s.jam_selesai && nowHHMM >= s.jam_mulai && nowHHMM <= s.jam_selesai;
                                        return (
                                        <div
                                            key={s.id}
                                            className="card"
                                            onClick={() => { if (isAdmin) { setSesiForm(s); setIsSesiEditModalOpen(true); } }}
                                            style={{
                                                ...kelasDetailStyles.sesiCard,
                                                background: s.aktif ? 'var(--surface)' : 'var(--surface-hover)',
                                                border: isCurrent ? '2px solid var(--primary)' : '1px solid var(--border)',
                                                cursor: isAdmin ? 'pointer' : 'default',
                                                animationDelay: `${idx * 0.04}s`
                                            }}
                                        >
                                            <div style={kelasDetailStyles.sesiHeader}>
                                                <div style={kelasDetailStyles.sesiBadgeSmall}>
                                                    <span>SESI {s.urutan}</span>
                                                </div>
                                                {isCurrent ? (
                                                    <Badge variant="success">AKTIF</Badge>
                                                ) : !s.aktif ? (
                                                    <Badge variant="neutral">OFF</Badge>
                                                ) : null}
                                            </div>
                                            <div style={kelasDetailStyles.sesiName}>{s.nama_sesi}</div>
                                            <div style={kelasDetailStyles.sesiTime}>
                                                <Clock size={14} />
                                                <span>{s.jam_mulai} – {s.jam_selesai}</span>
                                            </div>
                                            {isAdmin && (
                                                <div style={kelasDetailStyles.sesiEditHint}>
                                                    <Settings size={12} /> Klik untuk edit
                                                </div>
                                            )}
                                        </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Kalender Agenda */}
                            <div style={kelasDetailStyles.kalenderSection}>
                                <div style={kelasDetailStyles.sectionActionBar}>
                                    <div>
                                        <h3 style={kelasDetailStyles.sectionSubtitle}>Agenda &amp; Libur Akademik</h3>
                                        <p style={kelasDetailStyles.sectionDescription}>{kalenderList.length} agenda tercatat</p>
                                    </div>
                                    {isAdmin && (
                                        <button className="btn btn-primary" onClick={() => setIsAgendaModalOpen(true)} style={kelasDetailStyles.addButton}>
                                            <Plus size={18} /> Atur Libur
                                        </button>
                                    )}
                                </div>
                                <div style={kelasDetailStyles.kalenderList}>
                                    {kalenderList.length === 0 ? (
                                        <div className="card" style={kelasDetailStyles.emptyState}>
                                            <Calendar size={48} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                            <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>Tidak ada agenda khusus.</p>
                                        </div>
                                    ) : (
                                        kalenderList.map((kl: KalenderItem, idx: number) => (
                                            <div key={kl.id} className="card" style={{
                                                ...kelasDetailStyles.kalenderCard(kl.status === 'libur' ? '#ef4444' : 'var(--primary)'),
                                                padding: '16px',
                                                borderRadius: '16px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 12,
                                                animationDelay: `${idx * 0.04}s`
                                            }}>
                                                <div style={{ ...kelasDetailStyles.kalenderContent, minWidth: 0, flex: 1, flexWrap: 'wrap', gap: 10 }}>
                                                    <div style={kelasDetailStyles.kalenderDate}>
                                                        <div style={kelasDetailStyles.kalenderDayIcon}>
                                                            <Calendar size={18} />
                                                        </div>
                                                        <div>
                                                            <div style={kelasDetailStyles.kalenderDateText}>
                                                                {new Date(kl.tanggal).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}
                                                            </div>
                                                            <div style={kelasDetailStyles.kalenderSesi}>
                                                                {kl.nama_sesi || 'Sepanjang Hari'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div style={{ ...kelasDetailStyles.kalenderMeta, flexWrap: 'wrap', gap: 8 }}>
                                                        <Badge variant={kl.status === 'libur' ? 'error' : 'success'}>
                                                            {String(kl.status || 'libur').toUpperCase()}
                                                        </Badge>
                                                        {kl.keterangan && (
                                                            <span style={{ ...kelasDetailStyles.kalenderKeterangan, wordBreak: 'break-word' }}>{kl.keterangan}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                {isAdmin && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-sm"
                                                        aria-label="Hapus agenda"
                                                        onClick={async () => {
                                                            if (confirm('Hapus agenda ini?')) {
                                                                await kalenderService.delete(kl.id);
                                                                addToast('success', 'Agenda berhasil dihapus');
                                                                fetchData();
                                                            }
                                                        }}
                                                        style={{
                                                            width: 44, height: 44, padding: 0, borderRadius: 10,
                                                            background: '#fef2f2', color: '#dc2626', flexShrink: 0
                                                        }}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Libur Rutin Section */}
                            <div style={kelasDetailStyles.liburRutinSection}>
                                <div style={kelasDetailStyles.sectionActionBar}>
                                    <div>
                                        <h3 style={kelasDetailStyles.sectionSubtitle}>Libur Rutin</h3>
                                        <p style={kelasDetailStyles.sectionDescription}>{liburRutinList.length} jadwal rutin</p>
                                    </div>
                                    {isAdmin && (
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => {
                                                setLiburRutinForm({ hari: 1, minggu_ke: 0, sesi_ids: [], keterangan: '' });
                                                setIsLiburRutinModalOpen(true);
                                            }}
                                            style={kelasDetailStyles.addButton}
                                        >
                                            <Plus size={18} /> Tambah Libur Rutin
                                        </button>
                                    )}
                                </div>
                                <div style={kelasDetailStyles.liburRutinList}>
                                    {liburRutinList.length === 0 ? (
                                        <div className="card" style={kelasDetailStyles.emptyState}>
                                            <Calendar size={48} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                            <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>Tidak ada libur rutin.</p>
                                        </div>
                                    ) : (
                                        liburRutinList.map((lr: LiburRutinItem, idx: number) => {
                                            const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
                                            const mingguLabels = ['Tiap Minggu', 'Ke-1', 'Ke-2', 'Ke-3', 'Ke-4', 'Ke-5'];
                                            const sesiName = lr.nama_sesi || 'Full Day';
                                            return (
                                                <div key={lr.id} className="card" style={{
                                                    ...kelasDetailStyles.liburRutinCard,
                                                    background: 'var(--surface)',
                                                    border: '1px solid var(--border)',
                                                    borderRadius: '16px',
                                                    gap: 12,
                                                    animationDelay: `${idx * 0.04}s`
                                                }}>
                                                    <div style={{ ...kelasDetailStyles.liburRutinContent, minWidth: 0, flex: 1, flexWrap: 'wrap', gap: 10 }}>
                                                        <div style={kelasDetailStyles.liburRutinIcon}>
                                                            <Calendar size={18} />
                                                        </div>
                                                        <div style={{ ...kelasDetailStyles.liburRutinInfo, minWidth: 0, flex: '1 1 160px' }}>
                                                            <div style={kelasDetailStyles.liburRutinTitle}>
                                                                Setiap {hariNames[lr.hari] || 'Hari'} {lr.minggu_ke > 0 ? mingguLabels[lr.minggu_ke] : ''}
                                                            </div>
                                                            <div style={kelasDetailStyles.liburRutinSesi}>
                                                                <Clock size={12} /> {sesiName}
                                                            </div>
                                                            {lr.keterangan && (
                                                                <div style={{ ...kelasDetailStyles.liburRutinKeterangan, marginTop: 4 }}>
                                                                    {lr.keterangan}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {isAdmin && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-ghost btn-sm"
                                                            aria-label="Hapus libur rutin"
                                                            onClick={() => handleDeleteLiburRutin(lr.id)}
                                                            style={{
                                                                width: 44, height: 44, padding: 0, borderRadius: 10,
                                                                background: '#fef2f2', color: '#dc2626', flexShrink: 0
                                                            }}
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                        );
                    })()}

                    {/* JADWAL MENGAJAR SECTION */}
                    {activeTab === 'jadwal_mengajar' && (() => {
                        const todayIso = new Date().toISOString().split('T')[0];
                        const formatDateId = (iso?: string) => {
                            if (!iso) return '-';
                            const d = new Date(iso + 'T00:00:00');
                            if (isNaN(d.getTime())) return iso;
                            return d.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
                        };

                        const q = jadwalSearch.trim().toLowerCase();
                        const filtered = jadwalMengajarList.filter((j: JadwalMengajarItem) => {
                            if (jadwalFilter === 'upcoming' && j.tanggal < todayIso) return false;
                            if (q && !j.nama_guru?.toLowerCase().includes(q) && !j.nama_sesi?.toLowerCase().includes(q) && !j.tanggal?.includes(q)) return false;
                            return true;
                        });

                        const grouped = filtered.reduce((acc: Record<string, JadwalMengajarItem[]>, item: JadwalMengajarItem) => {
                            if (!acc[item.tanggal]) acc[item.tanggal] = [];
                            acc[item.tanggal].push(item);
                            return acc;
                        }, {});
                        const dateKeys = Object.keys(grouped).sort((a, b) => jadwalFilter === 'upcoming' ? a.localeCompare(b) : b.localeCompare(a));

                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div className="card" style={{ ...kelasDetailStyles.progresCard, padding: '20px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                                    <div>
                                        <h3 style={kelasDetailStyles.progresTitle}>Jadwal Mengajar Dewan Guru</h3>
                                        <p style={kelasDetailStyles.progresDescription}>Jadwal pengajian harian per sesi dan target halaman</p>
                                    </div>
                                    {isAdmin && (
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                            <button
                                                type="button"
                                                className="btn btn-secondary"
                                                style={{ ...kelasDetailStyles.addButton, minHeight: 44 }}
                                                onClick={async () => {
                                                    if (availableGuru.length === 0) {
                                                        const gRes = await guruService.getAll().catch(() => ({ data: [] }));
                                                        setAvailableGuru(gRes.data || []);
                                                    }
                                                    setIsGenerateJadwalModalOpen(true);
                                                }}
                                            >
                                                <Sparkles size={18} /> Generate Jadwal
                                            </button>
                                            <button
                                                className="btn btn-primary"
                                                style={{ ...kelasDetailStyles.addButton, minHeight: 44 }}
                                                onClick={async () => {
                                                    const gRes = await guruService.getAll().catch(() => ({ data: [] }));
                                                    setAvailableGuru(gRes.data || []);
                                                    setJadwalForm(f => ({
                                                        ...f,
                                                        guru_id: f.guru_id || gRes.data?.[0]?.id || 0,
                                                        sesi_id: f.sesi_id || sesiList[0]?.id || 0
                                                    }));
                                                    setIsJadwalModalOpen(true);
                                                }}
                                            >
                                                <Plus size={18} /> Tambah Jadwal
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                        {[
                                            { id: 'upcoming' as const, label: 'Hari Ini & Mendatang' },
                                            { id: 'all' as const, label: `Semua (${jadwalMengajarList.length})` }
                                        ].map(f => {
                                            const active = jadwalFilter === f.id;
                                            return (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    onClick={() => setJadwalFilter(f.id)}
                                                    style={{
                                                        padding: '8px 14px',
                                                        minHeight: 40,
                                                        borderRadius: 999,
                                                        fontSize: 12.5,
                                                        fontWeight: active ? 700 : 600,
                                                        background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                                        color: active ? 'var(--ivory)' : 'var(--text-secondary)',
                                                        border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    {f.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <input
                                        type="search"
                                        className="form-input"
                                        placeholder="Cari guru, sesi, atau tanggal..."
                                        value={jadwalSearch}
                                        onChange={e => setJadwalSearch(e.target.value)}
                                        style={{ maxWidth: 260, minHeight: 40 }}
                                    />
                                </div>

                                {dateKeys.length === 0 ? (
                                    <div style={kelasDetailStyles.emptyState}>
                                        <Calendar size={44} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                        <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Belum ada jadwal mengajar untuk filter ini.</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                        {dateKeys.slice(0, 60).map((tgl) => {
                                            const isToday = tgl === todayIso;
                                            return (
                                            <div key={tgl} style={{
                                                padding: '14px 16px',
                                                borderRadius: 16,
                                                background: isToday ? 'var(--primary-glow)' : 'var(--surface-hover)',
                                                border: isToday ? '1.5px solid var(--primary)' : '1px solid var(--border-light)'
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                                    <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                                                        {formatDateId(tgl)}
                                                    </div>
                                                    {isToday && <Badge variant="success">Hari Ini</Badge>}
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 8 }}>
                                                    {grouped[tgl].map((item: JadwalMengajarItem) => (
                                                        <div key={item.id} style={{
                                                            padding: '10px 12px',
                                                            borderRadius: 12,
                                                            background: 'var(--surface)',
                                                            border: '1px solid var(--border)',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            gap: 8
                                                        }}>
                                                            <div style={{ minWidth: 0 }}>
                                                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)' }}>{item.nama_sesi}</div>
                                                                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'break-word' }}>{item.nama_guru}</div>
                                                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                                                                    Target: {item.target_halaman} hal
                                                                </div>
                                                            </div>
                                                            {isAdmin && (
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-ghost btn-sm"
                                                                    onClick={() => handleDeleteJadwal(item.id)}
                                                                    aria-label="Hapus jadwal"
                                                                    style={{ width: 34, height: 34, padding: 0, color: 'var(--danger)' }}
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                        );
                    })()}

                    {/* LEMBAR TEROBOSAN SECTION */}
                    {activeTab === 'terobosan' && (() => {
                        const formatDateId = (iso?: string) => {
                            if (!iso) return '-';
                            const d = new Date(iso + 'T00:00:00');
                            if (isNaN(d.getTime())) return iso;
                            return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
                        };

                        const q = terobosanSearch.trim().toLowerCase();
                        const filtered = terobosanList.filter((t: TerobosanItem) =>
                            !q ||
                            t.nama_guru?.toLowerCase().includes(q) ||
                            t.keterangan?.toLowerCase().includes(q) ||
                            String(t.hadits_dari).includes(q) ||
                            String(t.hadits_sampai).includes(q)
                        );

                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div className="card" style={{ ...kelasDetailStyles.progresCard, padding: '20px', background: 'var(--surface)', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                                    <div>
                                        <h3 style={kelasDetailStyles.progresTitle}>Lembar Terobosan Hadits</h3>
                                        <p style={kelasDetailStyles.progresDescription}>Catatan capaian nomor hadits per jilid dan sesi pengajian</p>
                                    </div>
                                    {(isAdmin || isGuru) && (
                                        <button
                                            className="btn btn-primary"
                                            style={{ ...kelasDetailStyles.addButton, minHeight: 44 }}
                                            onClick={async () => {
                                                const gRes = await guruService.getAll().catch(() => ({ data: [] }));
                                                setAvailableGuru(gRes.data || []);
                                                setEditingTerobosan(null);
                                                setTerobosanForm({
                                                    tanggal: new Date().toISOString().split('T')[0],
                                                    guru_id: gRes.data?.[0]?.id || 0,
                                                    sesi_id: sesiList[0]?.id || 0,
                                                    jilid: '1',
                                                    hadits_dari: '',
                                                    hadits_sampai: '',
                                                    keterangan: ''
                                                });
                                                setIsTerobosanModalOpen(true);
                                            }}
                                        >
                                            <Plus size={18} /> Catat Terobosan
                                        </button>
                                    )}
                                </div>

                                <div style={{ marginBottom: 16 }}>
                                    <input
                                        type="search"
                                        className="form-input"
                                        placeholder="Cari guru, nomor hadits, atau keterangan bab..."
                                        value={terobosanSearch}
                                        onChange={e => setTerobosanSearch(e.target.value)}
                                    />
                                </div>

                                {filtered.length === 0 ? (
                                    <div style={kelasDetailStyles.emptyState}>
                                        <BookMarkedIcon size={44} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                        <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Belum ada catatan lembar terobosan pada periode ini.</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                        {filtered.map((t: TerobosanItem) => (
                                            <div key={t.id} style={{
                                                padding: '16px',
                                                borderRadius: 16,
                                                background: 'var(--surface-hover)',
                                                border: '1px solid var(--border-light)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 10
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                                        <Badge variant="success">Jilid {t.jilid}</Badge>
                                                        <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{t.nama_guru}</span>
                                                        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                                                            {formatDateId(t.tanggal)} · {t.nama_sesi}
                                                        </span>
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'nowrap', flexShrink: 0 }}>
                                                        <Badge variant="info" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                                                            Hadits {t.hadits_dari} – {t.hadits_sampai}
                                                        </Badge>
                                                        {(isAdmin || isGuru) && (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-ghost btn-sm"
                                                                    onClick={() => openEditTerobosanModal(t)}
                                                                    aria-label="Edit terobosan"
                                                                    style={{ width: 36, height: 36, padding: 0, color: 'var(--primary)' }}
                                                                >
                                                                    <Edit size={15} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-ghost btn-sm"
                                                                    onClick={() => handleDeleteTerobosan(t.id)}
                                                                    aria-label="Hapus terobosan"
                                                                    style={{ width: 36, height: 36, padding: 0, color: 'var(--danger)' }}
                                                                >
                                                                    <Trash2 size={15} />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                {t.keterangan && (
                                                    <div style={{
                                                        fontSize: 13,
                                                        color: 'var(--text-secondary)',
                                                        padding: '8px 12px',
                                                        borderRadius: 10,
                                                        background: 'var(--surface)',
                                                        border: '1px solid var(--border-light)'
                                                    }}>
                                                        {t.keterangan}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        );
                    })()}

                    {/* ABSENSI SECTION */}
                    {activeTab === 'absensi' && (() => {
                        const formatTanggalAbsen = (tgl: string) => {
                            if (!tgl) return '-';
                            const parts = tgl.split('T')[0].split('-').map(Number);
                            if (parts.length === 3 && parts.every(n => !Number.isNaN(n))) {
                                const d = new Date(parts[0], parts[1] - 1, parts[2]);
                                return d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
                            }
                            return tgl;
                        };
                        const statusLabelMap: Record<string, string> = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alfa: 'Alfa' };
                        const groupedMap: Record<string, { key: string; tanggal: string; sesi_id: number | null; nama_sesi: string; students: AbsensiHistoryItem[] }> = {};
                        for (const curr of absensiHistory) {
                            const tgl = (curr.tanggal || '').split('T')[0];
                            const key = `${tgl}__${curr.sesi_id ?? curr.nama_sesi ?? 'sesi'}`;
                            if (!groupedMap[key]) {
                                groupedMap[key] = {
                                    key,
                                    tanggal: tgl,
                                    sesi_id: curr.sesi_id ?? null,
                                    nama_sesi: curr.nama_sesi || 'Sesi',
                                    students: []
                                };
                            }
                            groupedMap[key].students.push(curr);
                        }
                        const sessions = Object.values(groupedMap).sort((a, b) => {
                            if (a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
                            return (b.sesi_id || 0) - (a.sesi_id || 0);
                        });
                        const totalCounts = absensiHistory.reduce((c: { hadir: number; izin: number; sakit: number; alfa: number }, item: AbsensiHistoryItem) => {
                            const st = (item.status || 'hadir').toLowerCase() as 'hadir' | 'izin' | 'sakit' | 'alfa';
                            if (c[st] !== undefined) c[st] += 1;
                            return c;
                        }, { hadir: 0, izin: 0, sakit: 0, alfa: 0 });
                        const totalRecords = absensiHistory.length;
                        const hadirPct = totalRecords > 0 ? Math.round((totalCounts.hadir / totalRecords) * 100) : 0;

                        return (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div style={kelasDetailStyles.sectionActionBar}>
                                <div>
                                    <h3 style={kelasDetailStyles.sectionSubtitle}>Riwayat Kehadiran</h3>
                                    {sessions.length > 0 && (
                                        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                                            {sessions.length} sesi tercatat • Tingkat kehadiran {hadirPct}%
                                        </p>
                                    )}
                                </div>
                                {(isAdmin || isGuru) && (
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => navigate(`/dashboard/absensi?kelas_id=${kelasId}`)}
                                        style={kelasDetailStyles.addButton}
                                    >
                                        <ClipboardList size={18} /> Catat Absen
                                    </button>
                                )}
                            </div>

                            {sessions.length > 0 && (
                                <div className="card" style={{ padding: '14px 16px', marginBottom: 14, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                        {([
                                            { id: 'all', label: `Semua (${totalRecords})` },
                                            { id: 'hadir', label: `Hadir (${totalCounts.hadir})` },
                                            { id: 'izin', label: `Izin (${totalCounts.izin})` },
                                            { id: 'sakit', label: `Sakit (${totalCounts.sakit})` },
                                            { id: 'alfa', label: `Alfa (${totalCounts.alfa})` },
                                        ] as const).map(f => {
                                            const active = absensiStatusFilter === f.id;
                                            return (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    onClick={() => setAbsensiStatusFilter(f.id)}
                                                    style={{
                                                        padding: '6px 12px',
                                                        borderRadius: 999,
                                                        fontSize: 12.5,
                                                        fontWeight: 700,
                                                        minHeight: 34,
                                                        cursor: 'pointer',
                                                        border: active ? '1px solid var(--primary)' : '1px solid var(--border-light)',
                                                        background: active ? 'var(--primary)' : 'var(--surface-hover)',
                                                        color: active ? '#fff' : 'var(--text-secondary)',
                                                        transition: 'background-color 0.2s ease, color 0.2s ease'
                                                    }}
                                                >
                                                    {f.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {sessions.length === 0 ? (
                                <div className="card" style={kelasDetailStyles.emptyState}>
                                    <ClipboardList size={48} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                    <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>Belum ada catatan absensi.</p>
                                </div>
                            ) : (
                                <div style={kelasDetailStyles.absensiList}>
                                    {sessions.map((session, idx: number) => {
                                        const counts = session.students.reduce((c: Record<string, number>, item: AbsensiHistoryItem) => {
                                            const st = (item.status || 'hadir').toLowerCase();
                                            c[st] = (c[st] || 0) + 1;
                                            return c;
                                        }, { hadir: 0, izin: 0, sakit: 0, alfa: 0 });
                                        const filteredStudents = absensiStatusFilter === 'all'
                                            ? session.students
                                            : session.students.filter((a: AbsensiHistoryItem) => (a.status || 'hadir').toLowerCase() === absensiStatusFilter);
                                        if (absensiStatusFilter !== 'all' && filteredStudents.length === 0) return null;
                                        const isSessionOpen = !!expandedAbsensi[session.key] || absensiStatusFilter !== 'all';
                                        const displayTitle = `${formatTanggalAbsen(session.tanggal)} • ${session.nama_sesi}`;
                                        return (
                                        <div key={session.key} className="card" style={{
                                            ...kelasDetailStyles.absensiSessionCard,
                                            padding: 0,
                                            overflow: 'hidden',
                                            animationDelay: `${idx * 0.04}s`
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '14px 16px' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => setExpandedAbsensi(prev => ({ ...prev, [session.key]: !expandedAbsensi[session.key] }))}
                                                    aria-expanded={isSessionOpen}
                                                    style={{
                                                        flex: 1,
                                                        minWidth: 200,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        flexWrap: 'wrap',
                                                        gap: 10,
                                                        background: 'transparent',
                                                        textAlign: 'left',
                                                        cursor: 'pointer',
                                                        padding: 0
                                                    }}
                                                >
                                                    <div style={kelasDetailStyles.absensiSessionTitle}>
                                                        <Calendar size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                                        <span>{displayTitle}</span>
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginLeft: 'auto' }}>
                                                        <Badge variant="success">H {counts.hadir}</Badge>
                                                        {counts.izin > 0 && <Badge variant="warning">I {counts.izin}</Badge>}
                                                        {counts.sakit > 0 && <Badge variant="info">S {counts.sakit}</Badge>}
                                                        {counts.alfa > 0 && <Badge variant="error">A {counts.alfa}</Badge>}
                                                        <ChevronRight
                                                            size={16}
                                                            style={{
                                                                color: 'var(--text-muted)',
                                                                transform: isSessionOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                                                                transition: 'transform 0.2s ease',
                                                                marginLeft: 2
                                                            }}
                                                        />
                                                    </div>
                                                </button>
                                                {(isAdmin || isGuru) && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary"
                                                        title="Ubah absensi sesi ini"
                                                        onClick={() => navigate(`/dashboard/absensi?kelas_id=${kelasId}&tanggal=${session.tanggal}${session.sesi_id ? `&sesi_id=${session.sesi_id}` : ''}`)}
                                                        style={{ padding: '6px 10px', fontSize: 12, minHeight: 34, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                                                    >
                                                        <Edit size={13} /> Ubah
                                                    </button>
                                                )}
                                            </div>
                                            {isSessionOpen && (
                                                <div style={{ ...kelasDetailStyles.absensiStudents, padding: '12px 16px 16px', borderTop: '1px solid var(--border-light)' }}>
                                                    {filteredStudents.map((a: AbsensiHistoryItem, sIdx: number) => {
                                                        const st = (a.status || 'hadir').toLowerCase();
                                                        const variant = st === 'hadir' ? 'success' : st === 'izin' ? 'warning' : st === 'sakit' ? 'info' : 'error';
                                                        const namaSantri = a.santri_nama || a.nama_santri || '-';
                                                        return (
                                                        <div key={a.id} style={{
                                                            ...kelasDetailStyles.absensiStudentItem,
                                                            gap: 12,
                                                            animationDelay: `${sIdx * 0.02}s`
                                                        }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                                                                <SantriAvatar santri={{ nama: namaSantri, foto: a.santri_foto }} size={34} />
                                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                                    <div style={{ ...kelasDetailStyles.absensiStudentName, wordBreak: 'break-word' }}>{namaSantri}</div>
                                                                    {(a.waktu_absen || a.catatan) && (
                                                                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 2, fontSize: 11.5, color: 'var(--text-muted)' }}>
                                                                            {a.waktu_absen && (
                                                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                                                                    <Clock size={11} /> {a.waktu_absen}
                                                                                </span>
                                                                            )}
                                                                            {a.catatan && <span>• {a.catatan}</span>}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <Badge variant={variant}>
                                                                {statusLabelMap[st] || st.toUpperCase()}
                                                            </Badge>
                                                        </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                        );
                    })()}

                    {/* JURNAL SECTION */}
                    {activeTab === 'jurnal' && (
                        <div style={kelasDetailStyles.sectionContent}>
                            <div style={kelasDetailStyles.sectionActionBar}>
                                <h3 style={kelasDetailStyles.sectionSubtitle}>Jurnal Pengajian</h3>
                                {(isAdmin || isGuru) && (
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => navigate(`/dashboard/jurnal?kelas_id=${kelasId}&action=create`)}
                                        style={kelasDetailStyles.addButton}
                                    >
                                        <BookMarkedIcon size={18} /> Buat Jurnal
                                    </button>
                                )}
                            </div>
                            {jurnalHistory.length === 0 ? (
                                <div className="card" style={kelasDetailStyles.emptyState}>
                                    <FileText size={48} color="var(--text-muted)" style={{ opacity: 0.3 }} />
                                    <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>Belum ada catatan jurnal.</p>
                                </div>
                            ) : (
                                <div style={kelasDetailStyles.jurnalList}>
                                    {jurnalHistory.map((j: JurnalItem, idx: number) => (
                                        <div key={j.id} className="card" style={{
                                            ...kelasDetailStyles.jurnalCard,
                                            animationDelay: `${idx * 0.04}s`
                                        }}>
                                            <div style={{ ...kelasDetailStyles.jurnalHeader, flexWrap: 'wrap', gap: 10 }}>
                                                <div style={kelasDetailStyles.jurnalDateSection}>
                                                    <div style={kelasDetailStyles.jurnalDateIcon}>
                                                        <Calendar size={17} />
                                                    </div>
                                                    <div>
                                                        <div style={kelasDetailStyles.jurnalDateText}>
                                                            {new Date(j.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                        </div>
                                                        <div style={kelasDetailStyles.jurnalSesi}>
                                                            <Clock size={12} /> {j.nama_sesi || '-'}
                                                        </div>
                                                    </div>
                                                </div>
                                                <Badge variant="success">Hal. {j.halaman}</Badge>
                                            </div>

                                            <div style={{
                                                padding: '12px 14px',
                                                borderRadius: 12,
                                                background: 'var(--surface-hover)',
                                                border: '1px solid var(--border-light)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 6
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                                                    <BookOpen size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                                    <span>{j.nama_kitab || '-'}{j.jilid ? ` · Jilid ${j.jilid}` : ''}</span>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
                                                    <GraduationCap size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                                                    <span>{j.nama_guru || '-'}</span>
                                                </div>
                                            </div>

                                            {j.catatan && (
                                                <div style={{
                                                    marginTop: 10,
                                                    fontSize: 12.5,
                                                    color: 'var(--text-secondary)',
                                                    lineHeight: 1.45
                                                }}>
                                                    {j.catatan}
                                                </div>
                                            )}

                                            {canManageJurnal(j) && (
                                                <div style={{
                                                    marginTop: 12,
                                                    paddingTop: 10,
                                                    borderTop: '1px solid var(--border-light)',
                                                    display: 'flex',
                                                    justifyContent: 'flex-end',
                                                    gap: 8
                                                }}>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-sm"
                                                        onClick={() => openEditJurnalModal(j)}
                                                        aria-label="Edit jurnal"
                                                        style={{ minHeight: 44, padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}
                                                    >
                                                        <Edit size={14} /> Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost btn-sm"
                                                        onClick={() => setDeleteJurnalTarget(j)}
                                                        aria-label="Hapus jurnal"
                                                        style={{ minHeight: 44, padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--danger)' }}
                                                    >
                                                        <Trash2 size={14} /> Hapus
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Modals (unchanged structure, just keeping functionality) */}
            <Modal
                isOpen={isSantriModalOpen}
                onClose={() => setIsSantriModalOpen(false)}
                title="Tambah Santri ke Kelas"
                size="md"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsSantriModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={handleAddSantri} disabled={submitting || !selectedSantri.length}>
                            Tambah {selectedSantri.length} Santri
                        </button>
                    </>
                }
            >
                <div style={{ marginBottom: 16 }}><input className="form-input" placeholder="Cari santri..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} /></div>
                <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {availableSantri.filter(s => s.nama.toLowerCase().includes(searchQuery.toLowerCase())).map(s => (
                        <div key={s.id} onClick={() => setSelectedSantri(p => p.includes(s.id) ? p.filter(id => id !== s.id) : [...p, s.id])}
                            style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', background: selectedSantri.includes(s.id) ? 'var(--primary-glow)' : 'transparent' }}>
                            <span>{s.nama} ({s.daerah})</span>
                            {selectedSantri.includes(s.id) && <CheckCircle2 size={18} className="text-primary" />}
                        </div>
                    ))}
                </div>
            </Modal>

            <Modal
                isOpen={isGuruModalOpen}
                onClose={() => { setIsGuruModalOpen(false); setEditingGuruId(null); }}
                title={editingGuruId ? 'Edit Target Guru' : 'Atur Target Guru'}
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => { setIsGuruModalOpen(false); setEditingGuruId(null); }}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleAddGuru()} disabled={submitting}>
                            <Save size={16} /> {editingGuruId ? 'Simpan Perubahan' : 'Simpan Konfigurasi'}
                        </button>
                    </>
                }
            >
                <form id="guruForm" onSubmit={handleAddGuru} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Pilih Guru</label>
                        <select className="form-input" value={guruForm.guru_id} onChange={e => setGuruForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))}>
                            {availableGuru.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Pilih Kitab</label>
                        <select className="form-input" value={guruForm.kitab_id} onChange={e => {
                            const kid = parseInt(e.target.value);
                            const kDetail = libraryKitab.find(k => k.id === kid);
                            const firstJilid = kDetail?.jilid?.[0];
                            setGuruForm(f => ({ 
                                ...f, 
                                kitab_id: kid,
                                jilid: firstJilid ? firstJilid.nomor_jilid : 1,
                                start_page: firstJilid ? firstJilid.halaman_awal.toString() : '1',
                                end_page: firstJilid ? firstJilid.halaman_akhir.toString() : '100'
                            }));
                        }}>
                            <option value="0">Pilih Kitab Terdaftar</option>
                            {kitabInKelas.map(kt => <option key={kt.kitab_id} value={kt.kitab_id}>{kt.nama_kitab}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Pilih Jilid</label>
                        <select className="form-input" value={guruForm.jilid} onChange={e => {
                            const selectedJilid = parseInt(e.target.value);
                            const kitabData = libraryKitab.find(k => k.id === guruForm.kitab_id);
                            const jilidDetail = kitabData?.jilid?.find((j: KitabJilidItem) => j.nomor_jilid === selectedJilid);
                            setGuruForm(f => ({ 
                                ...f, 
                                jilid: selectedJilid,
                                start_page: jilidDetail ? jilidDetail.halaman_awal.toString() : '1',
                                end_page: jilidDetail ? jilidDetail.halaman_akhir.toString() : '100'
                            }));
                        }}>
                             {libraryKitab.find(k => k.id === guruForm.kitab_id)?.jilid?.map((j: KitabJilidItem) => (
                                 <option key={j.nomor_jilid} value={j.nomor_jilid}>Jilid {j.nomor_jilid}</option>
                             )) || <option value="1">Jilid 1</option>}
                        </select>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Halaman Mulai</label>
                            <input type="number" className="form-input" value={guruForm.start_page} onChange={e => setGuruForm(f => ({ ...f, start_page: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Halaman Akhir</label>
                            <input type="number" className="form-input" value={guruForm.end_page} onChange={e => setGuruForm(f => ({ ...f, end_page: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tgl Mulai Pacing</label>
                            <input type="date" className="form-input" value={guruForm.start_date} onChange={e => setGuruForm(f => ({ ...f, start_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Mulai</label>
                            <select className="form-input" value={guruForm.start_sesi_id} onChange={e => setGuruForm(f => ({ ...f, start_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tgl Target Khatam</label>
                            <input type="date" className="form-input" value={guruForm.target_date} onChange={e => setGuruForm(f => ({ ...f, target_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Target</label>
                            <select className="form-input" value={guruForm.target_sesi_id} onChange={e => setGuruForm(f => ({ ...f, target_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Label Target (Opsional)</label>
                        <input className="form-input" placeholder="Contoh: Bab I - III" value={guruForm.target_label} onChange={e => setGuruForm(f => ({ ...f, target_label: e.target.value }))} />
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={isKitabModalOpen}
                onClose={() => setIsKitabModalOpen(false)}
                title="Tambah Materi Pelajaran"
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsKitabModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleAddKitab()} disabled={submitting}>
                            <Save size={16} /> Simpan Materi
                        </button>
                    </>
                }
            >
                <form id="kitabForm" onSubmit={handleAddKitab} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Pilih Kitab</label>
                        <select
                            className="form-input"
                            value={kitabForm.kitab_id}
                            onChange={e => {
                                const newId = parseInt(e.target.value);
                                const newPages = calculateKitabTotalPages(newId, libraryKitab);
                                setKitabForm(f => ({ ...f, kitab_id: newId, total_halaman: newPages }));
                            }}
                        >
                            {libraryKitab.map(kt => <option key={kt.id} value={kt.id}>{kt.nama_kitab}</option>)}
                        </select>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Total Halaman</label>
                            <input type="number" className="form-input" placeholder="Contoh: 150" value={kitabForm.total_halaman} onChange={e => setKitabForm(f => ({ ...f, total_halaman: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Tahun Periode</label>
                            <input type="number" className="form-input" placeholder="2026" value={kitabForm.tahun} onChange={e => setKitabForm(f => ({ ...f, tahun: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tgl Mulai</label>
                            <input type="date" className="form-input" value={kitabForm.start_date} onChange={e => setKitabForm(f => ({ ...f, start_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Mulai</label>
                            <select className="form-input" value={kitabForm.start_sesi_id} onChange={e => setKitabForm(f => ({ ...f, start_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tgl Target Khatam</label>
                            <input type="date" className="form-input" value={kitabForm.target_date} onChange={e => setKitabForm(f => ({ ...f, target_date: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi Target</label>
                            <select className="form-input" value={kitabForm.target_sesi_id} onChange={e => setKitabForm(f => ({ ...f, target_sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" placeholder="Target 1 semester" value={kitabForm.keterangan} onChange={e => setKitabForm(f => ({ ...f, keterangan: e.target.value }))} />
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={isAgendaModalOpen}
                onClose={() => setIsAgendaModalOpen(false)}
                title="Atur Agenda / Libur"
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsAgendaModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleAddAgenda()} disabled={submitting}>
                            <Save size={16} /> Simpan Agenda
                        </button>
                    </>
                }
            >
                <form id="agendaForm" onSubmit={handleAddAgenda} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Tanggal</label>
                        <input type="date" className="form-input" value={agendaForm.tanggal} onChange={e => setAgendaForm(f => ({ ...f, tanggal: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sesi (Pilih Full Day jika libur total)</label>
                        <select className="form-input" value={agendaForm.sesi_id} onChange={e => setAgendaForm(f => ({ ...f, sesi_id: e.target.value }))}>
                            <option value="">Full Day (Libur Total)</option>
                            {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Status</label>
                        <select className="form-input" value={agendaForm.status} onChange={e => setAgendaForm(f => ({ ...f, status: e.target.value as 'aktif' | 'libur' }))}>
                            <option value="libur">🛑 Libur / Off</option>
                            <option value="aktif">✅ Aktif / Masuk Luar Biasa</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" value={agendaForm.keterangan} onChange={e => setAgendaForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Alasan: Haul / Reuni / Libur Nasional" />
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={isSesiEditModalOpen}
                onClose={() => setIsSesiEditModalOpen(false)}
                title={sesiForm.id ? "Edit Sesi" : "Tambah Sesi Baru"}
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsSesiEditModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleUpdateSesi()} disabled={submitting}>
                            <Save size={16} /> Simpan Sesi
                        </button>
                    </>
                }
            >
                <form id="sesiForm" onSubmit={handleUpdateSesi} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Nama Sesi</label>
                        <input className="form-input" value={sesiForm.nama_sesi} onChange={e => setSesiForm(f => ({ ...f, nama_sesi: e.target.value }))} required placeholder="Contoh: Pagi / Sore" />
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Jam Mulai</label>
                            <input type="time" className="form-input" value={sesiForm.jam_mulai} onChange={e => setSesiForm(f => ({ ...f, jam_mulai: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jam Selesai</label>
                            <input type="time" className="form-input" value={sesiForm.jam_selesai} onChange={e => setSesiForm(f => ({ ...f, jam_selesai: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Urutan</label>
                        <input type="number" className="form-input" value={sesiForm.urutan} onChange={e => setSesiForm(f => ({ ...f, urutan: parseInt(e.target.value) }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Status</label>
                        <select className="form-input" value={sesiForm.aktif} onChange={e => setSesiForm(f => ({ ...f, aktif: parseInt(e.target.value) }))}>
                            <option value={1}>Aktif</option>
                            <option value={0}>Nonaktif</option>
                        </select>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={isLiburRutinModalOpen}
                onClose={() => setIsLiburRutinModalOpen(false)}
                title="Tambah Libur Rutin"
                size="sm"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsLiburRutinModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleAddLiburRutin()} disabled={submitting}>
                            <Save size={16} /> Simpan Libur Rutin
                        </button>
                    </>
                }
            >
                <form id="liburRutinForm" onSubmit={handleAddLiburRutin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="form-group">
                        <label className="form-label">Hari</label>
                        <select className="form-input" value={liburRutinForm.hari} onChange={e => setLiburRutinForm(f => ({ ...f, hari: parseInt(e.target.value) }))}>
                            <option value={1}>Senin</option>
                            <option value={2}>Selasa</option>
                            <option value={3}>Rabu</option>
                            <option value={4}>Kamis</option>
                            <option value={5}>Jumat</option>
                            <option value={6}>Sabtu</option>
                            <option value={0}>Minggu</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Minggu Ke</label>
                        <select className="form-input" value={liburRutinForm.minggu_ke} onChange={e => setLiburRutinForm(f => ({ ...f, minggu_ke: parseInt(e.target.value) }))}>
                            <option value={0}>Setiap Minggu</option>
                            <option value={1}>Minggu ke-1</option>
                            <option value={2}>Minggu ke-2</option>
                            <option value={3}>Minggu ke-3</option>
                            <option value={4}>Minggu ke-4</option>
                            <option value={5}>Minggu ke-5</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sesi (Boleh pilih lebih dari 1)</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8, padding: '12px', background: 'var(--surface-hover)', borderRadius: '12px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}>
                                <input 
                                    type="checkbox" 
                                    checked={liburRutinForm.sesi_ids.length === 0} 
                                    onChange={() => setLiburRutinForm(f => ({ ...f, sesi_ids: [] }))} 
                                />
                                <span style={{ color: liburRutinForm.sesi_ids.length === 0 ? 'var(--primary)' : 'inherit' }}>
                                    Full Day (Libur Total)
                                </span>
                            </label>
                            <div style={{ height: '1px', background: 'var(--border-light)', margin: '4px 0' }} />
                            {sesiList.map(s => (
                                <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '14px' }}>
                                    <input 
                                        type="checkbox" 
                                        checked={liburRutinForm.sesi_ids.includes(s.id)} 
                                        onChange={(e) => {
                                            const ids = e.target.checked 
                                                ? [...liburRutinForm.sesi_ids, s.id] 
                                                : liburRutinForm.sesi_ids.filter(id => id !== s.id);
                                            setLiburRutinForm(f => ({ ...f, sesi_ids: ids }));
                                        }} 
                                    />
                                    <span style={{ color: liburRutinForm.sesi_ids.includes(s.id) ? 'var(--primary)' : 'inherit' }}>
                                        Sesi {s.nama_sesi}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan</label>
                        <input className="form-input" value={liburRutinForm.keterangan} onChange={e => setLiburRutinForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Contoh: Libur Rutin Syahriah" />
                    </div>
                </form>
            </Modal>
            <Modal
                isOpen={isJadwalModalOpen}
                onClose={() => setIsJadwalModalOpen(false)}
                title="Tambah Jadwal Mengajar"
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => setIsJadwalModalOpen(false)}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleAddJadwal()} disabled={submitting}>
                            <Save size={16} /> Simpan Jadwal
                        </button>
                    </>
                }
            >
                <form onSubmit={handleAddJadwal} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tanggal</label>
                            <input type="date" className="form-input" value={jadwalForm.tanggal} onChange={e => setJadwalForm(f => ({ ...f, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi</label>
                            <select className="form-input" value={jadwalForm.sesi_id} onChange={e => setJadwalForm(f => ({ ...f, sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Dewan Guru</label>
                            <select className="form-input" value={jadwalForm.guru_id} onChange={e => setJadwalForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))}>
                                {availableGuru.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Target Halaman</label>
                            <input type="number" step="0.01" className="form-input" value={jadwalForm.target_halaman} onChange={e => setJadwalForm(f => ({ ...f, target_halaman: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Catatan (Opsional)</label>
                        <input className="form-input" value={jadwalForm.catatan} onChange={e => setJadwalForm(f => ({ ...f, catatan: e.target.value }))} placeholder="Catatan sesi" />
                    </div>
                </form>
            </Modal>

            <GenerateJadwalModal
                isOpen={isGenerateJadwalModalOpen}
                onClose={() => setIsGenerateJadwalModalOpen(false)}
                kelasId={kelasId}
                periodeId={selectedPeriodeId && selectedPeriodeId !== 'all' ? Number(selectedPeriodeId) : undefined}
                activePeriode={progressData.active_periode}
                guruList={availableGuru}
                sesiList={sesiList}
                onSuccess={async (msg) => {
                    addToast('success', msg);
                    await fetchData();
                }}
                onError={(msg) => addToast('error', msg)}
            />

            <Modal
                isOpen={isTerobosanModalOpen}
                onClose={() => { setIsTerobosanModalOpen(false); setEditingTerobosan(null); }}
                title={editingTerobosan ? 'Edit Lembar Terobosan' : 'Catat Lembar Terobosan'}
                footer={
                    <>
                        <button className="btn btn-ghost btn-md" onClick={() => { setIsTerobosanModalOpen(false); setEditingTerobosan(null); }}>Batal</button>
                        <button className="btn btn-primary btn-md" onClick={() => handleAddTerobosan()} disabled={submitting}>
                            <Save size={16} /> {editingTerobosan ? 'Simpan Perubahan' : 'Simpan Terobosan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleAddTerobosan} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tanggal</label>
                            <input type="date" className="form-input" value={terobosanForm.tanggal} onChange={e => setTerobosanForm(f => ({ ...f, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi</label>
                            <select className="form-input" value={terobosanForm.sesi_id} onChange={e => setTerobosanForm(f => ({ ...f, sesi_id: parseInt(e.target.value) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Dewan Guru</label>
                            <select className="form-input" value={terobosanForm.guru_id} onChange={e => setTerobosanForm(f => ({ ...f, guru_id: parseInt(e.target.value) }))}>
                                {availableGuru.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jilid</label>
                            <input type="number" min="1" className="form-input" value={terobosanForm.jilid} onChange={e => setTerobosanForm(f => ({ ...f, jilid: e.target.value }))} required />
                        </div>
                    </div>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Dari Hadits No.</label>
                            <input type="number" className="form-input" value={terobosanForm.hadits_dari} onChange={e => setTerobosanForm(f => ({ ...f, hadits_dari: e.target.value }))} placeholder="1394" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sampai Hadits No.</label>
                            <input type="number" className="form-input" value={terobosanForm.hadits_sampai} onChange={e => setTerobosanForm(f => ({ ...f, hadits_sampai: e.target.value }))} placeholder="1415" required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Keterangan / Bab</label>
                        <textarea className="form-input" rows={2} value={terobosanForm.keterangan} onChange={e => setTerobosanForm(f => ({ ...f, keterangan: e.target.value }))} placeholder="Nama bab / hadits" />
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={!!editingJurnal}
                onClose={() => setEditingJurnal(null)}
                title="Edit Jurnal Pengajian"
                size="md"
                footer={
                    <>
                        <button type="button" className="btn btn-ghost" onClick={() => setEditingJurnal(null)}>Batal</button>
                        <button type="button" className="btn btn-primary" onClick={handleUpdateJurnal} disabled={savingJurnal}>
                            {savingJurnal ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleUpdateJurnal} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Tanggal</label>
                            <input type="date" className="form-input" value={jurnalEditForm.tanggal} onChange={e => setJurnalEditForm(f => ({ ...f, tanggal: e.target.value }))} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Sesi</label>
                            <select className="form-input" value={jurnalEditForm.sesi_id} onChange={e => setJurnalEditForm(f => ({ ...f, sesi_id: parseInt(e.target.value, 10) }))}>
                                {sesiList.map(s => <option key={s.id} value={s.id}>{s.nama_sesi}</option>)}
                            </select>
                        </div>
                    </div>
                    {isAdmin && availableGuru.length > 0 && (
                        <div className="form-group">
                            <label className="form-label">Guru</label>
                            <select className="form-input" value={jurnalEditForm.guru_id} onChange={e => setJurnalEditForm(f => ({ ...f, guru_id: parseInt(e.target.value, 10) }))}>
                                {availableGuru.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="grid-2-cols">
                        <div className="form-group">
                            <label className="form-label">Kitab</label>
                            <select className="form-input" value={jurnalEditForm.kitab_id} onChange={e => setJurnalEditForm(f => ({ ...f, kitab_id: parseInt(e.target.value, 10) }))}>
                                {libraryKitab.map(kt => <option key={kt.id} value={kt.id}>{kt.nama_kitab}</option>)}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Jilid</label>
                            <input type="number" className="form-input" value={jurnalEditForm.jilid} onChange={e => setJurnalEditForm(f => ({ ...f, jilid: parseInt(e.target.value, 10) || 1 }))} />
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Halaman (Progres Terakhir)</label>
                        <input className="form-input" value={jurnalEditForm.halaman} onChange={e => setJurnalEditForm(f => ({ ...f, halaman: e.target.value }))} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Catatan</label>
                        <textarea className="form-input" rows={3} value={jurnalEditForm.catatan} onChange={e => setJurnalEditForm(f => ({ ...f, catatan: e.target.value }))} />
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteJurnalTarget}
                title="Hapus Jurnal Pengajian"
                message={`Anda yakin ingin menghapus jurnal "${deleteJurnalTarget?.nama_kitab || 'Pengajian'}" tanggal ${deleteJurnalTarget?.tanggal ? new Date(deleteJurnalTarget.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}?`}
                onConfirm={handleDeleteJurnal}
                onCancel={() => setDeleteJurnalTarget(null)}
                confirmText="Ya, Hapus"
                loading={deleteJurnalLoading}
            />

            <SantriDetailModal
                santri={detailSantri}
                onClose={() => setDetailSantri(null)}
                onEdit={isAdmin ? (s) => setEditSantriTarget(s) : undefined}
            />
            <SantriEditModal
                santri={editSantriTarget}
                onClose={() => setEditSantriTarget(null)}
                onSaved={() => {
                    addToast('success', 'Data & berkas santri berhasil diperbarui');
                    fetchData();
                }}
                onError={(msg) => addToast('error', msg)}
            />
        </div>
    );
}

// Premium Hub Card with Glowing Effects
interface HubCardPremiumProps {
    icon: React.ReactNode;
    glowColor: string;
    iconBg: string;
    title: string;
    footerText: string;
    onClick: () => void;
    badge?: string;
}

function HubCardPremium({ icon, glowColor, iconBg, title, footerText, onClick, badge }: HubCardPremiumProps) {
    return (
        <div className="hub-card" onClick={onClick} style={hubCardStyles.card}>
            <div style={{ ...hubCardStyles.glowEffect, background: glowColor }} data-glow />
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', position: 'relative', zIndex: 1 }}>
                <div style={{ ...hubCardStyles.iconWrapper, background: iconBg }}>
                    <div style={hubCardStyles.iconGlow}>{icon}</div>
                </div>
                <div style={hubCardStyles.content}>
                    <h3 style={hubCardStyles.title}>{title}</h3>
                </div>
                {badge && (
                    <div style={hubCardStyles.badge}>
                        <Badge variant="info">{badge}</Badge>
                    </div>
                )}
            </div>
            <div style={hubCardStyles.footer}>
                <span>{footerText}</span>
                <ChevronRight size={18} />
            </div>
        </div>
    );
}

// Inline Styles for Premium Glassmorphism Design
const kelasDetailStyles: Record<string, React.CSSProperties> = {
    pageContent: {
        padding: '20px',
        maxWidth: '1200px',
        margin: '0 auto'
    },
    backButtonContainer: {
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center'
    },
    backButton: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px 18px',
        borderRadius: '14px',
        background: 'rgba(255,255,255,0.8)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(226, 232, 240, 0.8)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        fontWeight: 600 as const,
        fontSize: '14px',
        color: 'var(--text-secondary)'
    },
    backButtonText: {
        fontWeight: 600,
        fontSize: '14px'
    },
    headerCard: {
        padding: '28px 32px',
        marginBottom: '24px',
        background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
        borderRadius: '24px',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 20px 50px rgba(5, 150, 105, 0.22)',
        border: '1px solid rgba(253, 254, 253, 0.22)'
    },
    headerGlowEffect: {
        position: 'absolute' as const,
        top: '-50%',
        right: '-20%',
        width: '300px',
        height: '300px',
        background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)',
        borderRadius: '50%',
        pointerEvents: 'none' as const
    },
    headerFloatingShape: {
        position: 'absolute' as const,
        bottom: '-30px',
        left: '-30px',
        width: '120px',
        height: '120px',
        background: 'radial-gradient(circle, rgba(74, 222, 128, 0.2) 0%, transparent 70%)',
        borderRadius: '50%',
        animation: 'float 6s ease-in-out infinite',
        pointerEvents: 'none' as const
    },
    headerContent: {
        position: 'relative' as const,
        zIndex: 1
    },
    headerBadge: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        background: 'rgba(255,255,255,0.15)',
        padding: '6px 16px',
        borderRadius: '100px',
        fontSize: '11px',
        fontWeight: 800,
        marginBottom: '12px',
        backdropFilter: 'blur(12px)',
        color: 'white',
        letterSpacing: '1px',
        border: '1px solid rgba(255,255,255,0.1)'
    },
    badgeDot: {
        width: '8px',
        height: '8px',
        background: '#4ade80',
        borderRadius: '50%',
        animation: 'pulse 2s ease-in-out infinite'
    },
    headerTitle: {
        fontSize: '28px',
        fontWeight: 900,
        color: 'white',
        letterSpacing: '-0.5px',
        marginBottom: '12px',
        lineHeight: 1.2
    },
    headerStats: {
        display: 'flex',
        flexWrap: 'wrap' as const,
        gap: '12px',
        color: 'white',
        alignItems: 'center'
    },
    headerStat: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '13px',
        fontWeight: 700,
        background: 'rgba(255,255,255,0.1)',
        padding: '6px 14px',
        borderRadius: '12px',
        border: '1px solid rgba(255,255,255,0.1)',
        backdropFilter: 'blur(8px)'
    },
    hubGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
        gap: '20px',
        padding: '24px 8px'
    },
    detailSection: {
        paddingBottom: '40px'
    },
    sectionHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        marginBottom: '24px',
        padding: '0 4px'
    },
    sectionIconWrapper: {
        width: '44px',
        height: '44px',
        borderRadius: '14px',
        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 8px 20px rgba(22, 163, 74, 0.3)'
    },
    sectionTitle: {
        fontSize: '22px',
        fontWeight: 800,
        color: 'var(--text-primary)',
        textTransform: 'capitalize' as const,
        letterSpacing: '-0.3px'
    },
    sectionContent: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '20px'
    },
    sectionActionBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0 4px',
        flexWrap: 'wrap' as const,
        gap: '12px'
    },
    sectionSubtitle: {
        fontSize: '18px',
        fontWeight: 800,
        color: 'var(--text-primary)',
        marginBottom: '4px'
    },
    sectionDescription: {
        fontSize: '13px',
        color: 'var(--text-muted)',
        fontWeight: 500
    },
    addButton: {
        borderRadius: '14px',
        padding: '12px 24px',
        height: 'auto',
        fontWeight: 700,
        fontSize: '14px',
        background: 'linear-gradient(135deg, var(--primary) 0%, #059669 100%)',
        border: 'none',
        color: 'white',
        boxShadow: '0 8px 16px rgba(22, 163, 74, 0.25)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
    },
    santriGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '12px'
    },
    santriCard: {
        padding: '16px 18px',
        borderRadius: '18px',
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap' as const,
        gap: '12px',
        boxShadow: 'var(--shadow-sm)',
        border: '1px solid var(--border)',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease',
        animation: 'slideInUp 0.4s ease forwards',
        opacity: 0
    },
    santriAvatar: {
        width: '46px',
        height: '46px',
        background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
        color: 'var(--ivory)',
        borderRadius: '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: '18px',
        flexShrink: 0
    },
    santriInfo: {
        flex: '1 1 160px',
        minWidth: 0
    },
    santriName: {
        fontWeight: 700,
        fontSize: '15.5px',
        color: 'var(--text-primary)',
        marginBottom: '4px',
        lineHeight: 1.35,
        wordBreak: 'break-word' as const
    },
    santriRegion: {
        fontSize: '13px',
        color: 'var(--text-secondary)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '5px',
        fontWeight: 500,
        lineHeight: 1.35,
        wordBreak: 'break-word' as const
    },
    statusBadge: {
        fontWeight: 700,
        fontSize: '11px',
        padding: '4px 10px',
        borderRadius: '8px'
    },
    emptyState: {
        padding: '60px 40px',
        textAlign: 'center' as const,
        color: 'var(--text-muted)',
        display: 'flex',
        flexDirection: 'column' as const,
        alignItems: 'center',
        borderRadius: '24px',
        background: 'linear-gradient(135deg, rgba(249,250,251,0.8) 0%, rgba(241,245,249,0.8) 100%)'
    },
    emptyText: {
        color: 'var(--text-muted)',
        padding: '20px',
        textAlign: 'center' as const
    },
    // Progres Guru Styles
    progresCard: {
        padding: '28px',
        borderRadius: '24px',
        background: 'white',
        boxShadow: '0 8px 30px rgba(0,0,0,0.06)'
    },
    progresHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '24px',
        flexWrap: 'wrap' as const,
        gap: '16px'
    },
    progresTitle: {
        fontSize: '20px',
        fontWeight: 800,
        color: 'var(--text-primary)',
        marginBottom: '6px'
    },
    progresDescription: {
        fontSize: '13px',
        color: 'var(--text-muted)',
        fontWeight: 500
    },
    sesiBadge: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        background: 'var(--primary-glow)',
        padding: '6px 12px',
        borderRadius: '100px',
        fontSize: '12px',
        fontWeight: 700,
        color: 'var(--primary)'
    },
    progresGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
        gap: '16px'
    },
    progresItemCard: {
        padding: '22px',
        borderRadius: '20px',
        border: '1px solid var(--border-light)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        animation: 'slideInUp 0.5s ease forwards',
        opacity: 0
    },
    progresItemHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '14px'
    },
    progresTeacherInfo: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
    },
    teacherAvatar: {
        width: '42px',
        height: '42px',
        borderRadius: '12px',
        background: 'linear-gradient(135deg, var(--primary) 0%, #3b82f6 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)'
    },
    teacherName: {
        fontWeight: 800,
        fontSize: '15px',
        color: 'var(--text-primary)',
        marginBottom: '2px'
    },
    teacherKitab: {
        fontSize: '12px',
        color: 'var(--text-secondary)',
        fontWeight: 500
    },
    behindBadge: {
        fontSize: '11px',
        padding: '4px 10px',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        fontWeight: 700
    },
    pageRange: {
        fontSize: '12px',
        color: 'var(--text-muted)',
        marginBottom: '12px',
        fontWeight: 500
    },
    progressTrackContainer: {
        marginBottom: '14px'
    },
    progressTrack: {
        height: '10px',
        background: '#e2e8f0',
        borderRadius: '10px',
        position: 'relative' as const
    },
    progressFill: {
        height: '100%',
        borderRadius: '10px',
        transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'absolute' as const,
        left: 0,
        top: 0
    },
    targetMarker: {
        position: 'absolute' as const,
        top: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 2,
        color: 'var(--primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    progressStats: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    statReal: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '2px'
    },
    statTarget: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '2px'
    },
    statLabel: {
        fontSize: '9px',
        fontWeight: 800,
        color: 'var(--text-muted)',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px'
    },
    statValue: {
        fontSize: '14px',
        fontWeight: 800
    },
    statValueTarget: {
        fontSize: '14px',
        fontWeight: 800,
        color: 'var(--primary)'
    },
    // Progres Materi Styles
    materiContent: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '24px',
        padding: '8px'
    },
    materiCard: {
        padding: '26px',
        borderRadius: '24px',
        border: '1px solid var(--border-light)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.05)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        animation: 'slideInUp 0.5s ease forwards',
        opacity: 0
    },
    materiHeader: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '16px',
        marginBottom: '20px'
    },
    materiIconWrapper: {
        width: '50px',
        height: '50px',
        borderRadius: '14px',
        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 4px 14px rgba(245, 158, 11, 0.3)'
    },
    materiInfo: {
        flex: 1
    },
    materiTitle: {
        fontSize: '18px',
        fontWeight: 800,
        color: 'var(--text-primary)',
        marginBottom: '6px',
        lineHeight: 1.3
    },
    materiMeta: {
        fontSize: '13px',
        color: 'var(--text-secondary)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontWeight: 500
    },
    metaDot: {
        color: 'var(--border)'
    },
    materiTarget: {
        color: 'var(--primary)',
        fontWeight: 700
    },
    materiPercent: {
        textAlign: 'right' as const,
        flexShrink: 0
    },
    percentValue: {
        fontSize: '26px',
        fontWeight: 900,
        display: 'block',
        lineHeight: 1
    },
    behindWarning: {
        fontSize: '9px',
        color: '#ef4444',
        fontWeight: 800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '3px',
        marginTop: '4px',
        textTransform: 'uppercase' as const
    },
    materiProgressContainer: {
        marginBottom: '16px'
    },
    materiProgressTrack: {
        height: '18px',
        background: '#f1f5f9',
        borderRadius: '20px',
        position: 'relative' as const,
        overflow: 'visible' as const
    },
    materiProgressFill: {
        height: '100%',
        borderRadius: '20px',
        transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'absolute' as const,
        left: 0,
        top: 0,
        boxShadow: '0 0 15px rgba(79, 70, 229, 0.25)'
    },
    materiTargetMarker: {
        position: 'absolute' as const,
        top: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column' as const,
        alignItems: 'center'
    },
    targetLabel: {
        position: 'absolute' as const,
        top: '-18px',
        left: '50%',
        transform: 'translateX(-50%)',
        fontSize: '9px',
        fontWeight: 800,
        color: 'var(--primary)',
        whiteSpace: 'nowrap' as const
    },
    materiFooter: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: '16px',
        borderTop: '1px solid var(--border-light)'
    },
    materiDate: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '12px',
        color: 'var(--text-muted)',
        fontWeight: 500
    },
    materiCurrent: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '13px',
        fontWeight: 700,
        color: 'var(--text-primary)'
    },
    // Guru Styles
    guruGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
        gap: '14px'
    },
    guruCard: {
        padding: '18px',
        borderRadius: '18px',
        border: '1px solid var(--border)',
        background: 'var(--surface)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column' as const,
        height: '100%',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        animation: 'slideInUp 0.35s ease forwards',
        opacity: 0
    },
    guruHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '14px'
    },
    guruAvatar: {
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%)',
        color: 'var(--ivory)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
    },
    guruInfo: {
        flex: 1,
        marginLeft: '12px'
    },
    guruName: {
        fontWeight: 800,
        fontSize: '16px',
        color: 'var(--text-primary)',
        marginBottom: '4px'
    },
    guruKitab: {
        fontSize: '13px',
        color: 'var(--primary)',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        gap: '4px'
    },
    deleteButton: {
        borderRadius: '10px',
        padding: '8px',
        color: '#ef4444',
        transition: 'all 0.2s ease'
    },
    guruTargetBox: {
        background: 'var(--surface-hover)',
        border: '1px solid var(--border-light)',
        padding: '14px',
        borderRadius: '12px',
        marginBottom: '14px'
    },
    targetLabelSmall: {
        fontSize: '10px',
        fontWeight: 800,
        color: 'var(--text-muted)',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px',
        marginBottom: '6px'
    },
    targetPages: {
        fontWeight: 800,
        fontSize: '16px',
        color: 'var(--text-primary)',
        marginBottom: '8px'
    },
    guruDates: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '12px'
    },
    dateItem: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '3px'
    },
    dateItemTarget: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '3px',
        textAlign: 'right' as const
    },
    dateLabel: {
        fontSize: '10px',
        fontWeight: 700,
        color: 'var(--text-muted)',
        textTransform: 'uppercase' as const
    },
    dateValue: {
        fontSize: '13px',
        fontWeight: 600,
        color: 'var(--text-secondary)'
    },
    dateValueTarget: {
        fontSize: '13px',
        fontWeight: 700,
        color: 'var(--primary)'
    },
    // Kitab Styles
    kitabGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '14px'
    },
    kitabCard: {
        padding: '22px',
        borderRadius: '22px',
        border: '1px solid var(--border-light)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        animation: 'slideInUp 0.4s ease forwards',
        opacity: 0
    },
    kitabHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '18px'
    },
    kitabIconWrapper: {
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxShadow: '0 4px 12px rgba(245, 158, 11, 0.25)'
    },
    kitabInfo: {
        flex: 1,
        marginLeft: '12px'
    },
    kitabName: {
        fontWeight: 800,
        fontSize: '16px',
        color: 'var(--text-primary)'
    },
    kitabStats: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '12px',
        marginBottom: '16px'
    },
    kitabStatBox: {
        background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
        padding: '14px',
        borderRadius: '12px'
    },
    kitabStatBoxTarget: {
        background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
        padding: '14px',
        borderRadius: '12px'
    },
    kitabStatLabel: {
        fontSize: '10px',
        fontWeight: 800,
        color: 'var(--text-muted)',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px',
        marginBottom: '6px'
    },
    kitabStatLabelTarget: {
        fontSize: '10px',
        fontWeight: 800,
        color: '#b45309',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px',
        marginBottom: '6px'
    },
    kitabStatValue: {
        fontWeight: 800,
        fontSize: '15px',
        color: 'var(--text-primary)'
    },
    kitabStatValueTarget: {
        fontWeight: 800,
        fontSize: '14px',
        color: '#b45309'
    },
    kitabFooter: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '12px',
        color: 'var(--text-muted)',
        fontWeight: 500,
        paddingTop: '14px',
        borderTop: '1px solid var(--border-light)'
    },
    // Sesi & Kalender Styles
    sesiSection: {
        marginBottom: '8px'
    },
    sesiGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: '12px'
    },
    sesiCard: {
        padding: '18px',
        borderRadius: '20px',
        border: '1px solid var(--border-light)',
        cursor: 'pointer',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        animation: 'slideInUp 0.4s ease forwards',
        opacity: 0,
        position: 'relative' as const
    },
    sesiHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '8px'
    },
    sesiBadgeSmall: {
        fontSize: '9px',
        fontWeight: 800,
        color: 'var(--text-muted)',
        letterSpacing: '0.5px'
    },
    sesiName: {
        fontWeight: 800,
        fontSize: '17px',
        color: 'var(--text-primary)',
        marginBottom: '6px'
    },
    sesiTime: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '13px',
        color: 'var(--primary)',
        fontWeight: 700,
        marginBottom: '8px'
    },
    sesiEditHint: {
        fontSize: '10px',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        fontWeight: 600
    },
    kalenderSection: {
        marginTop: '8px'
    },
    kalenderList: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '10px'
    },
    kalenderCard: (borderColor: string) => ({
        padding: '18px',
        borderRadius: '18px',
        border: 'none',
        borderLeft: `4px solid ${borderColor}`,
        boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        animation: 'slideInUp 0.4s ease forwards',
        opacity: 0,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    }),
    kalenderContent: {
        flex: 1
    },
    kalenderDate: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '10px'
    },
    kalenderDayIcon: {
        width: '40px',
        height: '40px',
        borderRadius: '12px',
        background: 'var(--primary-glow)',
        color: 'var(--primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    kalenderDateText: {
        fontWeight: 800,
        fontSize: '15px',
        color: 'var(--text-primary)',
        marginBottom: '2px'
    },
    kalenderSesi: {
        fontSize: '12px',
        color: 'var(--text-muted)',
        fontWeight: 500
    },
    kalenderMeta: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px'
    },
    kalenderKeterangan: {
        fontSize: '13px',
        fontWeight: 600,
        color: 'var(--text-secondary)'
    },
    kalenderDelete: {
        borderRadius: '10px',
        padding: '8px',
        color: '#ef4444',
        marginLeft: '12px',
        flexShrink: 0
    },
    liburRutinSection: {
        marginTop: '24px'
    },
    liburRutinList: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
        gap: '12px'
    },
    liburRutinCard: {
        padding: '16px',
        borderRadius: '18px',
        background: 'white',
        border: '1px solid var(--border-light)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        transition: 'all 0.3s ease',
        animation: 'slideInUp 0.4s ease forwards',
        opacity: 0
    },
    liburRutinContent: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        flex: 1
    },
    liburRutinIcon: {
        width: '36px',
        height: '36px',
        borderRadius: '10px',
        background: 'rgba(59, 130, 246, 0.1)',
        color: '#3b82f6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
    },
    liburRutinInfo: {
        flex: 1
    },
    liburRutinTitle: {
        fontWeight: 800,
        fontSize: '14px',
        color: 'var(--text-primary)'
    },
    liburRutinSesi: {
        fontSize: '11px',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        fontWeight: 600,
        marginTop: '2px'
    },
    liburRutinKeterangan: {
        fontSize: '11px',
        color: 'var(--text-secondary)',
        fontStyle: 'italic',
        marginTop: '4px',
        display: 'block'
    },
    liburRutinDelete: {
        color: '#ef4444',
        padding: '6px',
        borderRadius: '8px',
        opacity: 0.6,
        transition: 'opacity 0.2s ease'
    },
    // Absensi Styles
    absensiList: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '14px'
    },
    absensiSessionCard: {
        padding: '20px',
        borderRadius: '20px',
        border: '1px solid var(--border-light)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        animation: 'slideInUp 0.4s ease forwards',
        opacity: 0
    },
    absensiSessionHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
        paddingBottom: '12px',
        borderBottom: '1px solid var(--border-light)'
    },
    absensiSessionTitle: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontWeight: 800,
        fontSize: '15px',
        color: 'var(--primary)'
    },
    absensiStudents: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '10px'
    },
    absensiStudentItem: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 14px',
        borderRadius: '12px',
        background: 'var(--surface-hover)',
        transition: 'all 0.2s ease',
        animation: 'fadeIn 0.3s ease forwards',
        opacity: 0
    },
    absensiStudentName: {
        fontWeight: 600,
        fontSize: '14px',
        color: 'var(--text-primary)'
    },
    // Jurnal Styles
    jurnalList: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
        gap: '14px'
    },
    jurnalCard: {
        padding: '18px',
        borderRadius: '18px',
        border: '1px solid var(--border)',
        background: 'var(--surface)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column' as const,
        height: '100%',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        animation: 'slideInUp 0.35s ease forwards',
        opacity: 0
    },
    jurnalHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '14px'
    },
    jurnalDateSection: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
    },
    jurnalDateIcon: {
        width: '40px',
        height: '40px',
        borderRadius: '12px',
        background: 'var(--primary-glow)',
        color: 'var(--primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
    },
    jurnalDateText: {
        fontWeight: 800,
        fontSize: '15px',
        color: 'var(--text-primary)',
        marginBottom: '2px'
    },
    jurnalSesi: {
        fontSize: '12px',
        color: 'var(--text-muted)',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        gap: '4px'
    },
    jurnalHalaman: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        background: 'var(--primary-glow)',
        padding: '6px 12px',
        borderRadius: '100px',
        fontSize: '12px',
        fontWeight: 700,
        color: 'var(--primary)'
    },
    jurnalGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '16px',
        paddingTop: '14px',
        borderTop: '1px solid var(--border-light)'
    },
    jurnalInfo: {
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '4px'
    },
    jurnalLabel: {
        fontSize: '10px',
        fontWeight: 800,
        color: 'var(--text-muted)',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px'
    },
    jurnalValue: {
        fontWeight: 700,
        fontSize: '14px',
        color: 'var(--text-primary)'
    }
};

const hubCardStyles: Record<string, React.CSSProperties> = {
    card: {
        padding: '18px',
        background: 'var(--surface)',
        borderRadius: '18px',
        border: '1px solid var(--border)',
        cursor: 'pointer',
        transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
        display: 'flex',
        flexDirection: 'column' as const,
        gap: '14px',
        position: 'relative' as const,
        overflow: 'hidden' as const,
        boxShadow: 'var(--shadow-sm)',
        height: '100%'
    },
    glowEffect: {
        position: 'absolute' as const,
        top: '-60%',
        right: '-40%',
        width: '200px',
        height: '200px',
        borderRadius: '50%',
        opacity: 0,
        transition: 'opacity 0.4s ease',
        pointerEvents: 'none' as const
    },
    badge: {
        flexShrink: 0,
        marginLeft: 'auto'
    },
    iconWrapper: {
        width: '44px',
        height: '44px',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        transition: 'transform 0.2s ease',
        boxShadow: 'var(--shadow-xs)'
    },
    iconGlow: {
        color: 'var(--ivory)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    content: {
        flex: 1,
        minWidth: 0
    },
    title: {
        fontSize: '15.5px',
        fontWeight: 700,
        color: 'var(--text-primary)',
        marginBottom: '0',
        lineHeight: 1.3
    },
    footer: {
        marginTop: 'auto',
        paddingTop: '12px',
        borderTop: '1px solid var(--border-light)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        color: 'var(--primary)',
        fontWeight: 700,
        fontSize: '13.5px',
        position: 'relative' as const,
        zIndex: 1
    }
};

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.7; transform: scale(1.1); }
    }
    
    @keyframes float {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-10px); }
    }
    
    @keyframes slideInUp {
        from {
            opacity: 0;
            transform: translateY(20px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    
    .hub-card:hover {
        transform: translateY(-6px) scale(1.02);
        border-color: var(--primary);
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
    }
    
    .hub-card:hover [data-glow] {
        opacity: 1;
    }
    
    .santri-card:hover,
    .guru-card:hover,
    .kitab-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
    }
`;
document.head.appendChild(style);
