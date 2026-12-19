import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { fetchCloudState, restoreCloudState } from '../lib/api';
import {
  fetchCloudMeta,
  pullSnapshotFromFirestore,
  pushSnapshotToFirestore,
  type CloudSyncMeta,
} from '../lib/cloudSync';
import {
  FIREBASE_CONSOLE_URL,
  auth,
  formatCloudErrorMessage,
  signInWithGoogle,
  signOutFirebase,
} from '../lib/firebase';

interface CloudBackupPanelProps {
  onRestored: (message: string) => void;
}

class CloudErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: string | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error: formatCloudErrorMessage(error) };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-3 text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg space-y-1">
          <div className="font-bold">Gangguan Sinkronisasi Cloud</div>
          <div>{this.state.error}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

function formatShortDate(iso: string): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const CloudBackupPanelInner: React.FC<CloudBackupPanelProps> = ({ onRestored }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [busy, setBusy] = useState<'login' | 'push' | 'pull' | 'refresh' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [meta, setMeta] = useState<CloudSyncMeta | null>(null);
  const [serverCounts, setServerCounts] = useState<{
    overridesCount: number;
    auditLogsCount: number;
    changeRequestsCount: number;
    ticketsCount: number;
    accountOverridesCount: number;
  } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  async function refreshInfo(activeUser: User | null) {
    setError('');
    try {
      const state = await fetchCloudState();
      setServerCounts(state.counts);
      if (activeUser) {
        const cloudMeta = await fetchCloudMeta(activeUser.uid);
        setMeta(cloudMeta);
      } else {
        setMeta(null);
      }
    } catch (err) {
      setError(formatCloudErrorMessage(err));
    }
  }

  useEffect(() => {
    if (!authReady) return;
    void refreshInfo(user);
  }, [authReady, user]);

  async function handleGoogleLogin() {
    setError('');
    setNotice('');
    setBusy('login');
    try {
      const cred = await signInWithGoogle();
      setNotice(`Terhubung ke Firebase sebagai ${cred.user.email || 'Admin'}.`);
    } catch (err) {
      setError(formatCloudErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function handlePushToCloud() {
    if (!user) return;
    setError('');
    setNotice('');
    setBusy('push');
    try {
      const state = await fetchCloudState();
      const savedMeta = await pushSnapshotToFirestore(
        user.uid,
        user.email || '',
        {
          overrides: state.overrides,
          auditLogs: state.auditLogs,
          changeRequests: state.changeRequests,
          tickets: state.tickets,
          accountOverrides: state.accountOverrides,
        }
      );
      setMeta(savedMeta);
      setServerCounts(state.counts);
      setNotice(
        `Berhasil disimpan ke cloud (${savedMeta.overridesCount} edit, ${savedMeta.changeRequestsCount} usulan, ${savedMeta.auditLogsCount} riwayat, ${savedMeta.ticketsCount} tiket, ${savedMeta.accountOverridesCount} akun).`
      );
    } catch (err) {
      setError(formatCloudErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function handlePullFromCloud() {
    if (!user) return;
    setError('');
    setNotice('');
    setBusy('pull');
    try {
      const snapshot = await pullSnapshotFromFirestore(user.uid);
      const res = await restoreCloudState(snapshot);
      setServerCounts(res.counts);
      setNotice(res.message);
      onRestored(res.message);
    } catch (err) {
      setError(formatCloudErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleSignOut() {
    setError('');
    setNotice('');
    await signOutFirebase();
    setMeta(null);
  }

  return (
    <div className="p-4 bg-app-alt border border-app-border rounded-lg space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="text-sm font-bold text-app-primary flex items-center gap-1.5">
            <Cloud className="w-4 h-4 shrink-0" />
            Cadangan Cloud Permanen (Firestore)
          </div>
          <p className="text-xs text-app-muted">
            Simpan edit warga, usulan, riwayat, tiket, dan ubah PIN ke cloud agar tidak tereset saat redeploy Vercel.
          </p>
        </div>

        <a
          href={FIREBASE_CONSOLE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-app-primary hover:underline shrink-0"
        >
          Buka Database
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {error && (
        <div className="p-2.5 text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#EFC3C3] rounded-md">
          {error}
        </div>
      )}

      {notice && (
        <div className="p-2.5 text-xs text-[#175D34] bg-[#ECF9F1] border border-[#BBE0C8] rounded-md">
          {notice}
        </div>
      )}

      {serverCounts && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px]">
          <div className="bg-app-surface border border-app-border-soft rounded-md px-2 py-1.5">
            <div className="text-app-muted">Edit Warga</div>
            <div className="font-mono font-bold text-app-text">
              {serverCounts.overridesCount}
            </div>
          </div>
          <div className="bg-app-surface border border-app-border-soft rounded-md px-2 py-1.5">
            <div className="text-app-muted">Usulan</div>
            <div className="font-mono font-bold text-app-text">
              {serverCounts.changeRequestsCount}
            </div>
          </div>
          <div className="bg-app-surface border border-app-border-soft rounded-md px-2 py-1.5">
            <div className="text-app-muted">Riwayat</div>
            <div className="font-mono font-bold text-app-text">
              {serverCounts.auditLogsCount}
            </div>
          </div>
          <div className="bg-app-surface border border-app-border-soft rounded-md px-2 py-1.5">
            <div className="text-app-muted">Tiket SARI</div>
            <div className="font-mono font-bold text-app-text">
              {serverCounts.ticketsCount}
            </div>
          </div>
          <div className="bg-app-surface border border-app-border-soft rounded-md px-2 py-1.5 col-span-2 sm:col-span-1">
            <div className="text-app-muted">Akun/PIN</div>
            <div className="font-mono font-bold text-app-text">
              {serverCounts.accountOverridesCount}
            </div>
          </div>
        </div>
      )}

      {!user ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 rounded-lg cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            {busy === 'login' ? 'Menghubungkan...' : 'Masuk Google Admin'}
          </button>
          <span className="text-[11px] text-app-muted">
            Gunakan akun Google Admin terverifikasi.
          </span>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="text-app-text">
              Terhubung: <strong className="font-semibold">{user.email}</strong>
              {meta?.lastSyncedAt && (
                <span className="text-app-muted">
                  {' '}· Terakhir simpan: {formatShortDate(meta.lastSyncedAt)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 text-app-muted hover:text-app-text font-semibold cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              Keluar
            </button>
          </div>

          {meta && (
            <div className="text-[11px] text-app-muted">
              Di cloud saat ini: <strong className="text-app-text">{meta.overridesCount}</strong> edit warga ·{' '}
              <strong className="text-app-text">{meta.changeRequestsCount}</strong> usulan ·{' '}
              <strong className="text-app-text">{meta.auditLogsCount}</strong> riwayat ·{' '}
              <strong className="text-app-text">{meta.ticketsCount}</strong> tiket ·{' '}
              <strong className="text-app-text">{meta.accountOverridesCount}</strong> akun/PIN
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePushToCloud}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-50 rounded-lg cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              {busy === 'push' ? 'Menyimpan...' : 'Simpan ke Cloud'}
            </button>

            <button
              type="button"
              onClick={handlePullFromCloud}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 rounded-lg cursor-pointer"
            >
              <CloudDownload className="w-3.5 h-3.5" />
              {busy === 'pull' ? 'Memulihkan...' : 'Pulihkan dari Cloud'}
            </button>

            <button
              type="button"
              onClick={() => {
                setBusy('refresh');
                void refreshInfo(user).finally(() => setBusy(null));
              }}
              disabled={busy !== null}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-app-primary bg-app-surface border border-app-border hover:bg-app-hover disabled:opacity-50 rounded-lg cursor-pointer"
              aria-label="Muat ulang status cloud"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy === 'refresh' ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const CloudBackupPanel: React.FC<CloudBackupPanelProps> = (props) => (
  <CloudErrorBoundary>
    <CloudBackupPanelInner {...props} />
  </CloudErrorBoundary>
);
