import React, { useEffect, useRef, useState } from 'react';
import { Bot, CheckCircle2, FileText, RotateCcw, Send, Ticket, UserCheck, X } from 'lucide-react';
import {
  createCurhatTicket,
  fetchResidents,
  fetchTickets,
  sendCurhatToSari,
} from '../lib/api';
import type { CurhatMessage, CurhatTicket, ResidentRow, TerritoryAccount } from '../../shared/types';

interface CurhatSariViewProps {
  account: Omit<TerritoryAccount, 'pin'>;
  prelinkedResident: ResidentRow | null;
  onClearPrelinked: () => void;
}

function renderInlineFormatting(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-app-text">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 bg-app-canvas text-app-primary font-mono text-[12px] rounded"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-app-text">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedSariReply: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (!trimmed) {
      blocks.push(<div key={`sp-${i}`} className="h-1.5" />);
      continue;
    }

    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-t border-app-border-soft my-2" />);
      continue;
    }

    // Heading ####, ###, or ##
    if (/^#{2,4}\s+/.test(trimmed)) {
      const title = trimmed.replace(/^#{2,4}\s+/, '').replace(/\*\*/g, '');
      blocks.push(
        <h4
          key={`hd-${i}`}
          className="text-[13px] font-bold text-app-primary pt-2 pb-1 border-b border-app-border-soft"
        >
          {title}
        </h4>
      );
      continue;
    }

    // Numbered list: "1. ..."
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      blocks.push(
        <div key={`num-${i}`} className="flex items-start gap-2.5 pl-0.5 py-0.5">
          <span className="w-5 h-5 rounded-md bg-app-hover text-app-primary font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
            {numMatch[1]}
          </span>
          <p className="text-[13px] leading-relaxed text-app-text">
            {renderInlineFormatting(numMatch[2])}
          </p>
        </div>
      );
      continue;
    }

    // Bullet list (including indented sub-bullets): "- ..." or "* ..."
    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      const isIndented = /^\s{2,}/.test(rawLine);
      blocks.push(
        <div
          key={`bl-${i}`}
          className={`flex items-start gap-2 py-0.5 ${isIndented ? 'pl-6' : 'pl-1'}`}
        >
          <span className="text-app-accent font-bold leading-relaxed select-none">›</span>
          <p className="text-[13px] leading-relaxed text-app-text">
            {renderInlineFormatting(bulletMatch[1])}
          </p>
        </div>
      );
      continue;
    }

    // Normal paragraph
    blocks.push(
      <p key={`p-${i}`} className="text-[13px] leading-relaxed text-app-text">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  }

  return <div className="space-y-1">{blocks}</div>;
};

const QUICK_TOPICS = [
  'Bagaimana aturan Desil 1–4 pada DTSEN untuk usulan bansos?',
  'Langkah memperbaiki data warga anomali RW 00 atau RT kosong',
  'Syarat pengaktifan kembali PBI-JK dan usulan PKH 2026',
  'Prioritas bantuan untuk Lansia 60+ dan Penyandang Disabilitas',
];

function buildWelcomeMessage(account: Omit<TerritoryAccount, 'pin'>): CurhatMessage {
  return {
    id: 'welcome',
    sender: 'sari',
    timestamp: new Date().toISOString(),
    text: `Halo ${account.nama} (${account.jabatan}). Saya **Asisten SARI**, pendamping digital SAWARGA SEJAHTERA Kelurahan Mekarsari.\n\n### Hal yang Dapat Saya Bantu\n1. Menjelaskan aturan **DTSEN, Desil 1–4, PKH, Sembako/BPNT, Rastra, PBI-JK, dan Bantuan APBD/DBHCHT**.\n2. Memandu langkah pengajuan perbaikan data warga (termasuk **anomali RW 00 / RT kosong**) hingga persetujuan Admin Kelurahan.\n3. Mendengarkan curhat kendala lapangan RT/RW serta menindaklanjuti tiket pengaduan warga secara terstruktur.`,
  };
}

export const CurhatSariView: React.FC<CurhatSariViewProps> = ({
  account,
  prelinkedResident,
  onClearPrelinked,
}) => {
  const [messages, setMessages] = useState<CurhatMessage[]>(() => [buildWelcomeMessage(account)]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Ticket & Complaint Form State
  const [tickets, setTickets] = useState<CurhatTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [kategori, setKategori] = useState('Verifikasi Desil & DTSEN');
  const [keluhan, setKeluhan] = useState('');
  const [residentSearch, setResidentSearch] = useState('');
  const [residentOptions, setResidentOptions] = useState<ResidentRow[]>([]);
  const [selectedResident, setSelectedResident] = useState<ResidentRow | null>(prelinkedResident);
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketError, setTicketError] = useState('');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatBusy, chatError]);

  useEffect(() => {
    if (prelinkedResident) {
      setSelectedResident(prelinkedResident);
      setKategori(
        prelinkedResident.isAnomaly ? 'Perbaikan Anomali Wilayah' : 'Verifikasi Desil & DTSEN'
      );
    }
  }, [prelinkedResident]);

  useEffect(() => {
    setTicketsLoading(true);
    fetchTickets()
      .then((res) => setTickets(res.tickets))
      .catch(() => {
        // silent
      })
      .finally(() => setTicketsLoading(false));
  }, []);

  useEffect(() => {
    const q = residentSearch.trim();
    if (q.length < 2) {
      setResidentOptions([]);
      return;
    }
    const timer = setTimeout(() => {
      fetchResidents({ q, page: 1, pageSize: 10 })
        .then((res) => setResidentOptions(res.rows))
        .catch(() => setResidentOptions([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [residentSearch]);

  async function handleSendChat(textOverride?: string, isRetry = false) {
    const text = (textOverride ?? chatInput).trim();
    if (!text || chatBusy) return;

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ sender: m.sender, text: m.text }));

    if (!isRetry) {
      const userMsg: CurhatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      if (!textOverride) setChatInput('');
    }

    setChatError('');
    setLastFailedPrompt('');
    setChatBusy(true);

    try {
      const res = await sendCurhatToSari(text, historyForApi);
      const sariMsg: CurhatMessage = {
        id: `s-${Date.now()}`,
        sender: 'sari',
        text: res.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, sariMsg]);
    } catch (err) {
      setLastFailedPrompt(text);
      setChatError(err instanceof Error ? err.message : 'Gagal menghubungi Asisten SARI.');
    } finally {
      setChatBusy(false);
    }
  }

  function handleResetChat() {
    if (chatBusy) return;
    setMessages([buildWelcomeMessage(account)]);
    setChatError('');
    setLastFailedPrompt('');
  }

  async function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!keluhan.trim() || ticketBusy) return;
    setTicketError('');
    setTicketBusy(true);
    try {
      const res = await createCurhatTicket({
        kategori,
        keluhan: keluhan.trim(),
        residentId: selectedResident?.id,
      });
      setTickets((prev) => [res.ticket, ...prev]);
      setKeluhan('');
      setSelectedResident(null);
      setResidentSearch('');
      onClearPrelinked();
    } catch (err) {
      setTicketError(err instanceof Error ? err.message : 'Gagal membuat tiket pengaduan.');
    } finally {
      setTicketBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 Cols: Chat Curhat dengan Asisten SARI */}
      <section className="lg:col-span-7 bg-app-surface border border-app-border rounded-xl flex flex-col h-[680px] overflow-hidden">
        <div className="px-5 py-4 border-b border-app-border-soft bg-app-alt flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-app-primary flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#F0C76B]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-app-primary">
                Tanya Asisten SARI
              </h2>
              <p className="text-xs sm:text-sm text-app-muted">
                Tanya pakai bahasa biasa seputar bansos atau data warga
              </p>
            </div>
          </div>

          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleResetChat}
              disabled={chatBusy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold text-app-muted hover:text-app-primary bg-app-surface border border-app-border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-4 h-4" />
              Mulai Ulang
            </button>
          )}
        </div>

        {/* Quick Topic Buttons (Wrapped so no text is cut off) */}
        <div className="px-4 py-3 border-b border-app-border-soft bg-app-input space-y-2">
          <div className="text-xs font-semibold text-app-muted">
            Contoh pertanyaan (tinggal tekan salah satu):
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {QUICK_TOPICS.map((topic, idx) => (
              <button
                key={idx}
                type="button"
                disabled={chatBusy}
                onClick={() => handleSendChat(topic)}
                className="text-left px-3 py-2 text-xs font-semibold text-app-primary bg-app-surface hover:bg-app-hover border border-app-border rounded-lg transition-colors cursor-pointer min-h-[38px]"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-app-alt/60">
          {messages.map((msg) =>
            msg.sender === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] bg-app-primary text-white rounded-xl rounded-tr-xs px-4 py-3 text-[13px] leading-relaxed shadow-xs">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-app-primary flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-[#F0C76B]" />
                </div>
                <div className="max-w-[90%] bg-app-surface border border-app-border rounded-xl rounded-tl-xs px-4 py-3.5 shadow-2xs">
                  <div className="flex items-center justify-between gap-4 pb-1.5 mb-2 border-b border-app-border-soft">
                    <span className="text-xs font-bold text-app-primary">Asisten SARI</span>
                    <span className="text-[11px] font-mono tabular-nums text-app-muted">
                      {new Date(msg.timestamp).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <FormattedSariReply text={msg.text} />
                </div>
              </div>
            )
          )}

          {chatBusy && (
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-app-primary flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-[#F0C76B]" />
              </div>
              <div className="bg-app-surface border border-app-border rounded-xl px-4 py-3 text-xs text-app-muted">
                Asisten SARI sedang menyusun jawaban...
              </div>
            </div>
          )}

          {chatError && (
            <div className="p-3 text-xs text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg flex flex-wrap items-center justify-between gap-2">
              <span>{chatError}</span>
              {lastFailedPrompt && (
                <button
                  type="button"
                  onClick={() => handleSendChat(lastFailedPrompt, true)}
                  className="px-2.5 py-1 text-xs font-semibold text-[#A93232] bg-app-surface hover:bg-[#F9E3E3] border border-[#E5AEAE] rounded-md cursor-pointer"
                >
                  Coba Lagi
                </button>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendChat();
          }}
          className="p-4 border-t border-app-border-soft bg-app-alt flex items-center gap-2.5"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ketik pertanyaan Bapak/Ibu di sini..."
            className="flex-1 px-4 py-3 text-sm sm:text-base bg-app-surface border border-app-border rounded-xl text-app-text focus:outline-none focus:ring-2 focus:ring-app-primary/15 focus:border-app-primary min-h-[50px]"
          />
          <button
            type="submit"
            disabled={chatBusy || !chatInput.trim()}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-white bg-app-primary hover:bg-app-primary-hover disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[50px]"
          >
            <Send className="w-4 h-4" />
            Kirim
          </button>
        </form>
      </section>

      {/* Right 5 Cols: Form Pengaduan & Daftar Tiket */}
      <section className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleSubmitTicket}
          className="bg-app-surface border border-app-border rounded-xl p-5 space-y-3.5"
        >
          <div className="pb-3 border-b border-app-border-soft">
            <h3 className="text-sm font-bold text-app-primary flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Formulir Curhat &amp; Pengaduan Warga
            </h3>
            <p className="text-xs text-app-muted mt-0.5">
              Kirim laporan untuk mendapatkan nomor tiket, prioritas, dan langkah tindak lanjut otomatis dari Asisten SARI.
            </p>
          </div>

          {ticketError && (
            <div className="p-2.5 text-xs text-[#A93232] bg-[#FDF2F2] border border-[#EFC3C3] rounded-lg">
              {ticketError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-app-text mb-1">
              Kategori Laporan
            </label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
            >
              <option value="Verifikasi Desil & DTSEN">Verifikasi Desil &amp; DTSEN</option>
              <option value="Perbaikan Anomali Wilayah">Perbaikan Anomali Wilayah (RW/RT)</option>
              <option value="Pengaduan Bansos Belum Cair">Pengaduan Bansos Belum Cair / Gagal Salur</option>
              <option value="Usulan Lansia / Disabilitas">Usulan Prioritas Lansia / Disabilitas</option>
              <option value="Aktivasi PBI-JK / Kesehatan">Aktivasi PBI-JK / Rentan Kesehatan</option>
              <option value="Curhat Kendala Lapangan">Curhat Kendala Pendataan Lapangan</option>
            </select>
          </div>

          {/* Optional Linked Resident */}
          <div>
            <label className="block text-xs font-semibold text-app-text mb-1">
              Tautkan Warga Wilayah Anda (Opsional)
            </label>
            {selectedResident ? (
              <div className="p-2.5 bg-app-canvas border border-app-border rounded-lg flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-app-primary flex items-center gap-1.5 truncate">
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{selectedResident.nama}</span>
                  </div>
                  <div className="text-app-muted font-mono text-[11px] mt-0.5">
                    {selectedResident.nikMasked} · RW {selectedResident.rw}/RT {selectedResident.rt} · {selectedResident.desilTw4}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedResident(null);
                    onClearPrelinked();
                  }}
                  className="p-1 text-app-muted hover:text-[#A93232] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <input
                  type="text"
                  value={residentSearch}
                  onChange={(e) => setResidentSearch(e.target.value)}
                  placeholder="Ketik min. 2 huruf nama warga untuk menautkan..."
                  className="w-full px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:border-app-primary"
                />
                {residentOptions.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-app-surface border border-app-border rounded-lg shadow-lg max-h-44 overflow-y-auto divide-y divide-app-border-soft">
                    {residentOptions.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedResident(r);
                          setResidentOptions([]);
                          setResidentSearch('');
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-app-hover cursor-pointer"
                      >
                        <div className="font-semibold text-app-text">{r.nama}</div>
                        <div className="text-[11px] text-app-muted font-mono">
                          RW {r.rw}/RT {r.rt} · {r.desilTw4}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-app-text mb-1">
              Uraian Curhat / Keluhan Warga
            </label>
            <textarea
              rows={3}
              value={keluhan}
              onChange={(e) => setKeluhan(e.target.value)}
              placeholder="Ceritakan kondisi warga atau kendala bansos yang perlu ditindaklanjuti..."
              className="w-full px-3 py-2 text-xs bg-app-input border border-app-border rounded-lg text-app-text focus:outline-none focus:ring-2 focus:ring-app-primary/15 focus:border-app-primary"
              required
            />
          </div>

          <button
            type="submit"
            disabled={ticketBusy || !keluhan.trim()}
            className="w-full py-3.5 px-5 text-sm font-bold text-white bg-[#1B7A43] hover:bg-[#156336] disabled:opacity-50 rounded-xl transition-colors cursor-pointer min-h-[50px]"
          >
            {ticketBusy ? 'Sedang Mengirim...' : 'Kirim Pengaduan Warga'}
          </button>
        </form>

        {/* Ticket History List */}
        <div className="bg-app-surface border border-app-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-app-border-soft bg-app-alt flex items-center justify-between">
            <h3 className="text-xs font-bold text-app-primary flex items-center gap-1.5">
              <Ticket className="w-4 h-4" />
              Tiket Curhat &amp; Pengaduan ({tickets.length})
            </h3>
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-app-border-soft">
            {ticketsLoading ? (
              <div className="p-6 text-center text-xs text-app-muted">Memuat tiket...</div>
            ) : tickets.length === 0 ? (
              <div className="p-6 text-center text-xs text-app-muted">
                Belum ada tiket pengaduan di wilayah Anda.
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-app-primary">{t.ticketNumber}</span>
                    <span
                      className={`font-semibold ${
                        t.prioritas === 'Tinggi'
                          ? 'text-[#A93232]'
                          : t.prioritas === 'Sedang'
                          ? 'text-[#9A6315]'
                          : 'text-[#1B7A43]'
                      }`}
                    >
                      Prioritas {t.prioritas}
                    </span>
                  </div>

                  <div className="text-xs text-app-muted">
                    <span>{t.kategori}</span>
                    {t.residentName && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="font-semibold text-app-text">{t.residentName}</span>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-app-text bg-app-input border border-app-border-soft rounded-lg p-2.5">
                    {t.keluhan}
                  </p>

                  <div className="bg-[#ECF9F1] border border-[#BBE0C8] rounded-lg p-3 space-y-2">
                    <div className="text-xs font-bold text-[#175D34] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Tanggapan Asisten SARI
                    </div>
                    <p className="text-xs leading-relaxed text-[#1E5635]">
                      {t.ringkasanTanggapan}
                    </p>
                    <div className="space-y-1 pt-1 border-t border-[#CBEAD6]">
                      <div className="text-[11px] font-semibold text-[#175D34]">
                        Langkah Tindak Lanjut:
                      </div>
                      {t.langkahTindakLanjut.map((step, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-[11px] text-[#1E5635]">
                          <span className="font-mono font-bold">{i + 1}.</span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
