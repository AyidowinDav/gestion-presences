import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ChevronLeft, ChevronRight, Clock, MapPin, User,
  BookOpen, Tag, GraduationCap, LayoutGrid, CalendarSearch, Table2,
  Filter, Copy, Edit3, Plus, CheckCircle,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import Modal from '../components/Modal';
import EditSessionForm from '../components/forms/EditSessionForm';
import AddSessionForm from '../components/forms/AddSessionForm';
import apiService, { Seance } from '../services/api';

// ─── Constants ────────────────────────────────────────────────────────────────

const SLOT_ROWS = [
  { label: '07h30', start: '07:30', end: '08:00' },
  { label: '08h',   start: '08:00', end: '09:00' },
  { label: '09h',   start: '09:00', end: '10:00' },
  { label: '10h30', start: '10:30', end: '11:00' },
  { label: '11h',   start: '11:00', end: '12:00' },
  { label: '13h',   start: '13:00', end: '14:00' },
  { label: '14h',   start: '14:00', end: '15:00' },
  { label: '15h30', start: '15:30', end: '16:00' },
  { label: '16h',   start: '16:00', end: '17:00' },
  { label: '17h',   start: '17:00', end: '18:00' },
];

// Slot indices after which there is a break (rowspan stops here)
const SLOT_BREAK_AFTER = new Set([2, 4, 6]);

type GridRowDef =
  | { type: 'slot'; slotIndex: number }
  | { type: 'break'; label: string };

const GRID_ROW_DEFS: GridRowDef[] = [
  { type: 'slot',  slotIndex: 0 },
  { type: 'slot',  slotIndex: 1 },
  { type: 'slot',  slotIndex: 2 },
  { type: 'break', label: 'RÉCRÉATION 10h – 10h30' },
  { type: 'slot',  slotIndex: 3 },
  { type: 'slot',  slotIndex: 4 },
  { type: 'break', label: 'RÉCRÉATION 12h – 13h' },
  { type: 'slot',  slotIndex: 5 },
  { type: 'slot',  slotIndex: 6 },
  { type: 'break', label: 'RÉCRÉATION 15h – 15h30' },
  { type: 'slot',  slotIndex: 7 },
  { type: 'slot',  slotIndex: 8 },
  { type: 'slot',  slotIndex: 9 },
];

const DAYS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI'];

type TypeConfig = {
  label: string; bg: string; border: string; text: string;
  badgeBg: string; badgeText: string; dot: string; cardBg: string; borderFull: string;
};

const TYPE_CONFIG: Record<string, TypeConfig> = {
  cours: {
    label: 'Cours',
    bg: 'bg-blue-950', border: 'border-blue-700', text: 'text-white',
    badgeBg: 'bg-blue-100', badgeText: 'text-blue-800',
    dot: 'bg-blue-500', cardBg: 'bg-blue-50', borderFull: 'border-blue-200',
  },
  td: {
    label: 'TD',
    bg: 'bg-emerald-900', border: 'border-emerald-600', text: 'text-white',
    badgeBg: 'bg-emerald-100', badgeText: 'text-emerald-800',
    dot: 'bg-emerald-500', cardBg: 'bg-emerald-50', borderFull: 'border-emerald-200',
  },
  tp: {
    label: 'TPE',
    bg: 'bg-violet-900', border: 'border-violet-600', text: 'text-white',
    badgeBg: 'bg-violet-100', badgeText: 'text-violet-800',
    dot: 'bg-violet-500', cardBg: 'bg-violet-50', borderFull: 'border-violet-200',
  },
  examen: {
    label: 'Examen',
    bg: 'bg-rose-900', border: 'border-rose-600', text: 'text-white',
    badgeBg: 'bg-rose-100', badgeText: 'text-rose-800',
    dot: 'bg-rose-500', cardBg: 'bg-rose-50', borderFull: 'border-rose-200',
  },
};

function getTypeConfig(type: string): TypeConfig {
  return TYPE_CONFIG[type] ?? {
    label: type, bg: 'bg-slate-800', border: 'border-slate-600', text: 'text-white',
    badgeBg: 'bg-slate-100', badgeText: 'text-slate-800',
    dot: 'bg-slate-500', cardBg: 'bg-slate-50', borderFull: 'border-slate-200',
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}

// Uses LOCAL date — avoids UTC off-by-one for timezones ahead of UTC
function toDateStr(d: Date): string {
  const y  = d.getFullYear();
  const m  = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function getEffectiveStatut(session: Seance): string {
  if (session.statut === 'annule') return 'annule';
  const now = new Date();
  const [hD, mD] = session.heureDebut.split(':').map(Number);
  const [hF, mF] = session.heureFin.split(':').map(Number);
  const start = new Date(session.date); start.setHours(hD, mD, 0, 0);
  const end   = new Date(session.date); end.setHours(hF, mF, 0, 0);
  if (now < start) return 'planifie';
  if (now >= start && now <= end) return 'en_cours';
  if (session.statut === 'planifie') return 'annule';
  return 'termine';
}

const STATUT_STYLE: Record<string, string> = {
  planifie: 'bg-blue-100 text-blue-800',
  en_cours: 'bg-green-100 text-green-800',
  termine:  'bg-slate-600 text-white',
  annule:   'bg-red-100 text-red-800',
};

const STATUT_LABEL: Record<string, string> = {
  planifie: 'Planifié',
  en_cours: 'En cours',
  termine:  'Terminé',
  annule:   'Annulé',
};

function formatDateLong(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatWeekRange(monday: Date): string {
  const saturday = new Date(monday);
  saturday.setDate(saturday.getDate() + 5);
  return `${monday.getDate()} ${monday.toLocaleDateString('fr-FR', { month: 'long' })} — ${saturday.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CalendarPage() {
  const { data: { sessions, filieres, options, rooms, courses }, refreshSessions } = useAppData();

  // Filters
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedOption,  setSelectedOption]  = useState('');
  const [selectedNiveau,  setSelectedNiveau]  = useState('');
  const [selectedSalle,   setSelectedSalle]   = useState('');

  // View & navigation
  const [view,       setView]       = useState<'grid' | 'month'>('grid');
  const [weekStart,  setWeekStart]  = useState<Date>(() => getMondayOfWeek(new Date()));
  const [monthStart, setMonthStart] = useState<Date>(() => {
    const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1);
  });

  // Detail / edit / add modals
  const [selectedSession, setSelectedSession] = useState<Seance | null>(null);
  const [showEditModal,   setShowEditModal]   = useState(false);
  const [showAddModal,    setShowAddModal]    = useState(false);
  const [addInitial,      setAddInitial]      = useState<{ date?: string; hDebut?: string; hFin?: string }>({});

  // Context menu
  const [contextMenu, setContextMenu] = useState<{
    x: number; y: number; date: string; hDebut: string; hFin: string;
  } | null>(null);

  // Duplicate week
  const [showDupWeekModal,   setShowDupWeekModal]   = useState(false);
  const [dupWeekEndDate,     setDupWeekEndDate]     = useState('');
  const [dupWeekResult,      setDupWeekResult]      = useState<string | null>(null);
  const [dupWeekLoading,     setDupWeekLoading]     = useState(false);

  // Duplicate single session (inside detail panel)
  const [showDupForm,   setShowDupForm]   = useState(false);
  const [dupEndDate,    setDupEndDate]    = useState('');
  const [dupResult,     setDupResult]     = useState<string | null>(null);
  const [dupLoading,    setDupLoading]    = useState(false);

  const todayStr = toDateStr(new Date());

  // Close context menu on click outside
  useEffect(() => {
    const h = () => setContextMenu(null);
    window.addEventListener('click', h);
    return () => window.removeEventListener('click', h);
  }, []);

  // ── Derived data ─────────────────────────────────────────────────────────────

  const filteredOptionsForSelect = useMemo(() =>
    options.filter(o =>
      !selectedFiliere ||
      o.filiere_id === parseInt(selectedFiliere) ||
      o.filiere?.id === parseInt(selectedFiliere)
    )
  , [options, selectedFiliere]);

  const niveaux = useMemo(() =>
    [...new Set(courses.map(c => c.niveau).filter(Boolean))].sort()
  , [courses]);

  const weekDays = useMemo(() =>
    Array.from({ length: 6 }, (_, i) => {
      const d = new Date(weekStart); d.setDate(d.getDate() + i); return toDateStr(d);
    })
  , [weekStart]);

  const filteredSessions = useMemo(() => {
    // Mode salle : affiche toutes les séances de cette salle
    if (selectedSalle) {
      return sessions.filter(s => s.salle?.id === parseInt(selectedSalle));
    }
    // Mode filière : les 3 champs sont obligatoires
    if (!selectedFiliere || !selectedOption || !selectedNiveau) return [];
    return sessions.filter(s =>
      s.cours.filiere?.id === parseInt(selectedFiliere) &&
      s.cours.options?.id === parseInt(selectedOption) &&
      s.cours.niveau     === selectedNiveau
    );
  }, [sessions, selectedSalle, selectedFiliere, selectedOption, selectedNiveau]);

  // L'emploi du temps n'est affiché que si un filtre est actif
  const hasFilter = !!selectedSalle || (!!selectedFiliere && !!selectedOption && !!selectedNiveau);

  // Nearest week that has sessions (for the "jump" hint)
  const nearestWeekWithSessions = useMemo(() => {
    if (!hasFilter || filteredSessions.length === 0) return null;
    const sessionsInCurrentWeek = filteredSessions.filter(s => weekDays.includes(s.date));
    if (sessionsInCurrentWeek.length > 0) return null;
    const sorted = [...filteredSessions].sort((a, b) => a.date.localeCompare(b.date));
    const today = toDateStr(new Date());
    const future = sorted.find(s => s.date >= today);
    const target = future ?? sorted[sorted.length - 1];
    return getMondayOfWeek(new Date(target.date + 'T12:00:00'));
  }, [filteredSessions, weekDays, hasFilter]);

  const stats = useMemo(() => {
    const eff = filteredSessions.map(getEffectiveStatut);
    return {
      total:    filteredSessions.length,
      planifie: eff.filter(s => s === 'planifie').length,
      active:   eff.filter(s => s === 'en_cours' || s === 'termine').length,
      annule:   eff.filter(s => s === 'annule').length,
    };
  }, [filteredSessions]);

  // Span grid: [slotIndex][dayIndex] → { sessions[], span, skip }
  // Supports multiple sessions in the same slot (stacked display)
  // Sessions starting in a break zone are snapped to the next slot
  const spanGrid = useMemo(() => {
    const grid: { sessions: Seance[]; span: number; skip: boolean }[][] =
      SLOT_ROWS.map(() => DAYS.map(() => ({ sessions: [], span: 1, skip: false })));

    filteredSessions.forEach(session => {
      const di = weekDays.indexOf(session.date);
      if (di === -1) return;

      // 1. Find slot containing heureDebut
      let si = SLOT_ROWS.findIndex(s =>
        session.heureDebut >= s.start && session.heureDebut < s.end
      );
      // 2. If in break zone, snap to the next slot (first slot starting after heureDebut)
      if (si === -1) {
        si = SLOT_ROWS.findIndex(s => s.start > session.heureDebut);
      }
      if (si === -1) return; // fully outside grid (e.g. 22h00)

      // 3. Calculate span (respect break boundaries)
      let span = 1;
      for (let k = si + 1; k < SLOT_ROWS.length; k++) {
        if (SLOT_BREAK_AFTER.has(k - 1)) break;
        if (session.heureFin > SLOT_ROWS[k].start) span++;
        else break;
      }

      // 4. Place session in grid (multiple sessions in same slot are stacked)
      grid[si][di].sessions.push(session);
      // Only mark skip if this is a single-session span (multi-session cells don't use span)
      if (grid[si][di].sessions.length === 1) {
        grid[si][di].span = span;
        for (let k = si + 1; k < si + span; k++) {
          if (!grid[k][di].sessions.length) {
            grid[k][di].skip = true;
          }
        }
      } else {
        // Multiple sessions → reset to span 1, no skip
        grid[si][di].span = 1;
        // Clear skip markers set by the first session
        for (let k = si + 1; k < si + span; k++) {
          if (!grid[k][di].sessions.length) {
            grid[k][di].skip = false;
          }
        }
      }
    });
    return grid;
  }, [filteredSessions, weekDays]);

  // Month calendar grid (Mon→Sun rows)
  const monthCalendar = useMemo(() => {
    const year = monthStart.getFullYear(), month = monthStart.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay  = new Date(year, month + 1, 0);
    const start    = getMondayOfWeek(firstDay);
    const end      = new Date(lastDay);
    const dow      = end.getDay();
    if (dow !== 0) end.setDate(end.getDate() + (7 - dow));
    const weeks: string[][] = [];
    const cur = new Date(start);
    while (cur <= end) {
      const week: string[] = [];
      for (let i = 0; i < 7; i++) { week.push(toDateStr(new Date(cur))); cur.setDate(cur.getDate() + 1); }
      weeks.push(week);
    }
    return weeks;
  }, [monthStart]);

  // Orientation label for grid header
  const orientationLabel = selectedSalle
    ? `Salle : ${rooms.find(r => r.id === parseInt(selectedSalle))?.nom || selectedSalle}`
    : (selectedFiliere && selectedOption && selectedNiveau)
      ? `${filieres.find(f => f.id === parseInt(selectedFiliere))?.nom || ''} · ${options.find(o => o.id === parseInt(selectedOption))?.nom || ''} · ${selectedNiveau}`
      : '';

  // ── Handlers ──────────────────────────────────────────────────────────────────

  const handleFiliereChange = (val: string) => {
    setSelectedFiliere(val); setSelectedOption(''); setSelectedNiveau(''); setSelectedSalle('');
  };
  const handleSalleChange = (val: string) => {
    setSelectedSalle(val);
    if (val) { setSelectedFiliere(''); setSelectedOption(''); setSelectedNiveau(''); }
  };

  const navigateWeek  = (dir: number) => { setWeekStart(p => { const d = new Date(p); d.setDate(d.getDate() + dir * 7); return d; }); };
  const navigateMonth = (dir: number) => { setMonthStart(p => new Date(p.getFullYear(), p.getMonth() + dir, 1)); };
  const goToToday     = () => { setWeekStart(getMondayOfWeek(new Date())); setMonthStart(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); };

  const openDetail = (s: Seance) => {
    setSelectedSession(s); setShowDupForm(false); setDupResult(null); setDupEndDate('');
  };
  const closeDetail = () => { setSelectedSession(null); setShowDupForm(false); setDupResult(null); };

  const handleContextMenuAdd = () => {
    if (!contextMenu) return;
    setAddInitial({ date: contextMenu.date, hDebut: contextMenu.hDebut, hFin: contextMenu.hFin });
    setShowAddModal(true);
    setContextMenu(null);
  };

  const handleAddSession = async (data: any) => {
    try { await apiService.createSeance(data); await refreshSessions(); setShowAddModal(false); }
    catch (e) { console.error(e); }
  };

  const handleEditSession = async (data: any) => {
    if (!selectedSession) return;
    try {
      await apiService.updateSeance(selectedSession.id, data);
      await refreshSessions(); setShowEditModal(false); setSelectedSession(null);
    } catch (e) { console.error(e); }
  };

  // Duplicate single session dates
  const getDupSessionDates = useCallback((): string[] => {
    if (!selectedSession || !dupEndDate) return [];
    const orig    = new Date(selectedSession.date);
    const origDay = orig.getDay();
    const next    = getMondayOfWeek(new Date(orig.getTime() + 7 * 86400000));
    next.setDate(next.getDate() + (origDay === 0 ? 6 : origDay - 1));
    const end = new Date(dupEndDate);
    const dates: string[] = [];
    const d = new Date(next);
    while (d <= end) { dates.push(toDateStr(d)); d.setDate(d.getDate() + 7); }
    return dates;
  }, [selectedSession, dupEndDate]);

  const handleDuplicateSession = async () => {
    if (!selectedSession || !dupEndDate) return;
    setDupLoading(true);
    const dates = getDupSessionDates();
    const keys  = new Set(sessions.map(s => `${s.cours.id}|${s.salle?.id}|${s.date}|${s.heureDebut}|${s.heureFin}`));
    let created = 0, skipped = 0;
    for (const date of dates) {
      const key = `${selectedSession.cours.id}|${selectedSession.salle?.id}|${date}|${selectedSession.heureDebut}|${selectedSession.heureFin}`;
      if (keys.has(key)) { skipped++; continue; }
      try {
        await apiService.createSeance({
          cours_id: selectedSession.cours.id, salle_id: selectedSession.salle?.id ?? 0,
          date, heure_debut: selectedSession.heureDebut, heure_fin: selectedSession.heureFin, type: selectedSession.type,
        });
        created++; keys.add(key);
      } catch { skipped++; }
    }
    await refreshSessions(); setDupLoading(false);
    setDupResult(`${created} créée(s), ${skipped} doublon(s) ignoré(s)`);
  };

  // Sessions in current week for duplication
  const weekSessionsCount = useMemo(() =>
    filteredSessions.filter(s => weekDays.includes(s.date)).length
  , [filteredSessions, weekDays]);

  const getDupWeekPreview = useCallback(() => {
    if (!dupWeekEndDate) return [];
    const end = new Date(dupWeekEndDate);
    const list: { label: string; date: string }[] = [];
    const d = new Date(weekStart); d.setDate(d.getDate() + 7);
    let i = 1;
    while (d <= end) {
      list.push({ label: `S+${i}`, date: d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) });
      d.setDate(d.getDate() + 7); i++;
    }
    return list;
  }, [dupWeekEndDate, weekStart]);

  const handleDuplicateWeek = async () => {
    if (!dupWeekEndDate) return;
    setDupWeekLoading(true);
    const weekSessions = filteredSessions.filter(s => weekDays.includes(s.date));
    const end  = new Date(dupWeekEndDate);
    const keys = new Set(sessions.map(s => `${s.cours.id}|${s.salle?.id}|${s.date}|${s.heureDebut}|${s.heureFin}`));
    let created = 0, skipped = 0;
    const wCur = new Date(weekStart); wCur.setDate(wCur.getDate() + 7);
    while (wCur <= end) {
      for (const session of weekSessions) {
        const sDate   = new Date(session.date);
        const origMon = getMondayOfWeek(sDate);
        const offset  = Math.round((sDate.getTime() - origMon.getTime()) / 86400000);
        const newDate = new Date(wCur); newDate.setDate(newDate.getDate() + offset);
        if (newDate > end) continue;
        const dateStr = toDateStr(newDate);
        const key = `${session.cours.id}|${session.salle?.id}|${dateStr}|${session.heureDebut}|${session.heureFin}`;
        if (keys.has(key)) { skipped++; continue; }
        try {
          await apiService.createSeance({
            cours_id: session.cours.id, salle_id: session.salle?.id ?? 0,
            date: dateStr, heure_debut: session.heureDebut, heure_fin: session.heureFin, type: session.type,
          });
          created++; keys.add(key);
        } catch { skipped++; }
      }
      wCur.setDate(wCur.getDate() + 7);
    }
    await refreshSessions(); setDupWeekLoading(false);
    setDupWeekResult(`${created} créée(s), ${skipped} doublon(s) ignoré(s)`);
  };

  // ── Render: NavBar ────────────────────────────────────────────────────────────

  const NavBar = () => (
    <div className="flex items-center justify-between bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 mb-2 gap-2 flex-wrap">
      <div className="flex items-center gap-2 flex-wrap">
        {/* View toggle */}
        <div className="flex rounded-md overflow-hidden border border-gray-300">
          <button onClick={() => setView('grid')}
            className={`flex items-center gap-1 px-2 py-1 text-xs font-medium ${view === 'grid' ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
            <Table2 className="w-3 h-3" /> Grille
          </button>
          <button onClick={() => setView('month')}
            className={`flex items-center gap-1 px-2 py-1 text-xs font-medium ${view === 'month' ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
            <CalendarSearch className="w-3 h-3" /> Mois
          </button>
        </div>
        {/* Date picker */}
        <input type="date"
          onChange={e => { if (e.target.value) setWeekStart(getMondayOfWeek(new Date(e.target.value))); }}
          className="text-xs border border-gray-300 rounded px-2 py-1 bg-white" />
        {/* Today */}
        <button onClick={goToToday}
          className="text-xs px-2 py-1 bg-white border border-gray-300 rounded hover:bg-gray-50 font-medium text-gray-700">
          Aujourd'hui
        </button>
        {/* Duplicate week (grid only) */}
        {view === 'grid' && (
          <button onClick={() => { setShowDupWeekModal(true); setDupWeekResult(null); setDupWeekEndDate(''); }}
            className="flex items-center gap-1 text-xs px-2 py-1 bg-slate-900 text-white rounded hover:bg-slate-800 font-medium">
            <Copy className="w-3 h-3" /> Dupliquer la semaine
          </button>
        )}
      </div>
      {/* Week / Month nav */}
      <div className="flex items-center gap-1">
        <button onClick={() => view === 'grid' ? navigateWeek(-1) : navigateMonth(-1)}
          className="p-1 rounded hover:bg-gray-200 text-gray-600">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-semibold text-gray-800 min-w-[180px] text-center">
          {view === 'grid' ? formatWeekRange(weekStart) : formatMonthYear(monthStart)}
        </span>
        <button onClick={() => view === 'grid' ? navigateWeek(1) : navigateMonth(1)}
          className="p-1 rounded hover:bg-gray-200 text-gray-600">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  // ── Render: Grid view ─────────────────────────────────────────────────────────

  const GridView = () => (
    <div>
      <NavBar />
      {/* Hint: sessions exist but not in this week */}
      {nearestWeekWithSessions && (
        <div className="mb-2 flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-sm text-blue-800">
          <span>
            <strong>{stats.total} séance(s)</strong> trouvée(s) — aucune dans cette semaine.
          </span>
          <button
            onClick={() => setWeekStart(nearestWeekWithSessions)}
            className="ml-3 px-3 py-1 bg-slate-900 text-white text-xs rounded hover:bg-slate-800 font-medium whitespace-nowrap"
          >
            Aller à la semaine du {nearestWeekWithSessions.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
          </button>
        </div>
      )}
      {/* Header banner */}
      <div className="bg-slate-900 text-white px-6 py-3 rounded-t-lg text-center">
        <div className="text-sm font-black tracking-widest uppercase">Emploi du Temps</div>
        {orientationLabel && <div className="text-slate-300 text-xs mt-0.5">{orientationLabel}</div>}
      </div>
      {/* Table */}
      <div className="overflow-x-auto rounded-b-lg border border-slate-800">
        <table className="border-collapse w-full text-xs" style={{ tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: '88px', minWidth: '88px' }} />
            {DAYS.map((_, i) => <col key={i} style={{ minWidth: '110px' }} />)}
          </colgroup>
          <thead>
            <tr>
              <th className="bg-slate-950 text-white px-2 py-2 text-center font-bold border border-slate-700 text-[10px]">HORAIRES</th>
              {DAYS.map((day, di) => {
                const isToday = weekDays[di] === todayStr;
                return (
                  <th key={di} className={`px-1 py-2 text-center font-bold border border-gray-700 text-[10px] ${isToday ? 'bg-blue-600 text-white' : 'bg-gray-800 text-white'}`}>
                    {day}<br />
                    <span className="font-normal text-gray-300 text-[9px]">{formatDateShort(weekDays[di])}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {GRID_ROW_DEFS.map((rowDef, ri) => {
              if (rowDef.type === 'break') {
                return (
                  <tr key={ri}>
                    <td colSpan={7} className="py-1 px-2 text-center text-[10px] font-semibold bg-amber-50 text-amber-700 border-y border-amber-200">
                      {rowDef.label}
                    </td>
                  </tr>
                );
              }
              const si   = rowDef.slotIndex;
              const slot = SLOT_ROWS[si];
              return (
                <tr key={ri} style={{ height: '68px' }}>
                  <td className="bg-slate-950 text-white text-[10px] text-center font-bold px-1 border border-slate-700 align-middle">
                    {slot.label}
                  </td>
                  {DAYS.map((_, di) => {
                    const cell    = spanGrid[si][di];
                    const dayDate = weekDays[di];
                    if (cell.skip) return null;

                    // ── Cell with one or more sessions ────────────────────────
                    if (cell.sessions.length > 0) {
                      const isMulti = cell.sessions.length > 1;
                      const cellH   = cell.span * 68 - 6;
                      const perH    = isMulti ? Math.floor(cellH / cell.sessions.length) : cellH;

                      return (
                        <td key={di} rowSpan={cell.span}
                          style={{ minWidth: '110px', verticalAlign: 'top', padding: '2px' }}
                          className="bg-slate-950 border border-slate-800"
                          onContextMenu={e => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, date: dayDate, hDebut: slot.start, hFin: slot.end }); }}>
                          {cell.sessions.map(s => {
                            const cfg        = getTypeConfig(s.type);
                            const isSelected = selectedSession?.id === s.id;
                            return (
                              <div key={s.id}
                                style={{ height: `${perH}px`, padding: '3px', marginBottom: '2px' }}
                                className={`${cfg.bg} border-2 ${cfg.border} rounded cursor-pointer flex flex-col justify-between transition-all ${isSelected ? 'ring-2 ring-white brightness-125' : 'hover:brightness-110'}`}
                                onClick={() => openDetail(s)}>
                                <div className="font-black text-white text-[10px] leading-tight truncate flex items-center gap-1">
                                  {s.cours.code}
                                  {(s.coursParticipants?.length ?? 0) > 1 && (
                                    <span className="bg-white/25 text-white text-[7px] px-1 rounded font-bold" title="Séance mutualisée">
                                      +{s.coursParticipants!.length - 1}
                                    </span>
                                  )}
                                </div>
                                {selectedSalle ? (
                                  <div className="flex flex-wrap gap-0.5">
                                    {s.cours.filiere && (
                                      <span className="bg-slate-700 text-slate-100 text-[8px] px-1 rounded leading-tight">
                                        {s.cours.filiere.code || s.cours.filiere.nom}
                                      </span>
                                    )}
                                    {s.cours.options && (
                                      <span className="bg-slate-700 text-slate-100 text-[8px] px-1 rounded leading-tight">
                                        {s.cours.options.code || s.cours.options.nom}
                                      </span>
                                    )}
                                    <span className="bg-slate-600 text-white text-[8px] px-1 rounded leading-tight font-semibold">
                                      {s.cours.niveau}
                                    </span>
                                  </div>
                                ) : (
                                  <div className="text-slate-300 text-[9px] truncate">{s.salle?.nom || '—'}</div>
                                )}
                                <div className="text-slate-200 text-[9px]">{s.heureDebut} – {s.heureFin}</div>
                                <div className="text-slate-300 text-[9px] truncate">
                                  {s.cours.enseignant
                                    ? `${s.cours.enseignant.nom.toUpperCase()} ${s.cours.enseignant.prenom.charAt(0)}.`
                                    : '—'}
                                </div>
                              </div>
                            );
                          })}
                        </td>
                      );
                    }

                    // ── Empty cell ────────────────────────────────────────────
                    return (
                      <td key={di} style={{ minWidth: '110px', height: '68px' }}
                        className="bg-slate-950 border border-slate-800 cursor-context-menu"
                        onContextMenu={e => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, date: dayDate, hDebut: slot.start, hFin: slot.end }); }} />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Footer */}
      <div className="flex items-center justify-between mt-2 px-1 flex-wrap gap-2">
        <span className="text-xs text-gray-500 italic">N.B. : TPE = Travail Personnel de l'Étudiant</span>
        <div className="flex items-center gap-3">
          {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
            <div key={key} className="flex items-center gap-1">
              <div className={`w-2.5 h-2.5 rounded-sm ${cfg.dot}`} />
              <span className="text-xs text-gray-600">{cfg.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ── Render: Month view ────────────────────────────────────────────────────────

  const MonthView = () => {
    const dayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    return (
      <div>
        <NavBar />
        <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-700">
          <div className="grid grid-cols-7 border-b border-gray-700">
            {dayNames.map(d => (
              <div key={d} className="text-center text-[10px] font-bold text-gray-400 py-2 border-r border-gray-700 last:border-r-0">{d}</div>
            ))}
          </div>
          {monthCalendar.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7 border-t border-gray-700">
              {week.map((dateStr, di) => {
                const isCurMonth = new Date(dateStr).getMonth() === monthStart.getMonth();
                const isToday    = dateStr === todayStr;
                const daySessions = filteredSessions.filter(s => s.date === dateStr);
                return (
                  <div key={di}
                    className={`min-h-[80px] p-1 border-r border-gray-700 last:border-r-0 ${isToday ? 'bg-slate-800' : isCurMonth ? 'bg-gray-900' : 'bg-gray-950'}`}>
                    <div className={`text-[10px] font-bold mb-1 ${isToday ? 'text-blue-400' : isCurMonth ? 'text-gray-300' : 'text-gray-600'}`}>
                      {new Date(dateStr).getDate()}
                    </div>
                    <div className="space-y-0.5">
                      {daySessions.slice(0, 3).map(s => {
                        const cfg = getTypeConfig(s.type);
                        return (
                          <div key={s.id} onClick={() => openDetail(s)}
                            className={`${cfg.badgeBg} ${cfg.badgeText} text-[8px] px-1 py-0.5 rounded cursor-pointer truncate hover:opacity-80`}>
                            <span className="font-bold">{s.cours.niveau}</span> {s.cours.code}
                          </div>
                        );
                      })}
                      {daySessions.length > 3 && (
                        <div className="text-[8px] text-gray-500">+{daySessions.length - 3} de plus</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ── Render: Detail modal ──────────────────────────────────────────────────────

  const DetailModal = () => {
    if (!selectedSession || showEditModal) return null;
    const s          = selectedSession;
    const effectifSt = getEffectiveStatut(s);
    const cfg        = getTypeConfig(s.type);
    const canEdit    = effectifSt === 'planifie' || effectifSt === 'en_cours';
    const nextWeekMin = (() => {
      const d = new Date(s.date); d.setDate(d.getDate() + 7);
      return toDateStr(getMondayOfWeek(d));
    })();

    return (
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-screen items-center justify-center p-4">
          <div className="fixed inset-0 bg-gray-900 bg-opacity-75" onClick={closeDetail} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between p-5 border-b">
              <div className="flex flex-wrap gap-2">
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.badgeBg} ${cfg.badgeText}`}>{cfg.label}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUT_STYLE[effectifSt]}`}>{STATUT_LABEL[effectifSt]}</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-700 text-white">{s.cours.code}</span>
              </div>
              <button onClick={closeDetail} className="text-gray-400 hover:text-gray-600 ml-2 text-lg leading-none">✕</button>
            </div>
            {/* 6 info cards */}
            <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-indigo-50 rounded-lg p-3 border border-indigo-100">
                <div className="flex items-center gap-1 text-indigo-700 mb-1"><Clock className="w-3 h-3" /><span className="text-[10px] font-semibold uppercase tracking-wide">Horaire</span></div>
                <p className="text-xs font-bold text-indigo-900 capitalize">{formatDateLong(s.date)}</p>
                <p className="text-xs text-indigo-700">{s.heureDebut} – {s.heureFin}</p>
              </div>
              <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
                <div className="flex items-center gap-1 text-emerald-700 mb-1"><User className="w-3 h-3" /><span className="text-[10px] font-semibold uppercase tracking-wide">Enseignant</span></div>
                <p className="text-xs font-bold text-emerald-900">{s.cours.enseignant ? `${s.cours.enseignant.nom} ${s.cours.enseignant.prenom}` : '—'}</p>
                <p className="text-xs text-emerald-700">{s.cours.enseignant?.grade || '—'}</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 border border-amber-100">
                <div className="flex items-center gap-1 text-amber-700 mb-1"><MapPin className="w-3 h-3" /><span className="text-[10px] font-semibold uppercase tracking-wide">Salle</span></div>
                <p className="text-xs font-bold text-amber-900">{s.salle?.nom || '—'}</p>
                <p className="text-xs text-amber-700">{s.salle?.capacite ? `${s.salle.capacite} places` : '—'}</p>
              </div>
              <div className="bg-violet-50 rounded-lg p-3 border border-violet-100">
                <div className="flex items-center gap-1 text-violet-700 mb-1"><GraduationCap className="w-3 h-3" /><span className="text-[10px] font-semibold uppercase tracking-wide">Filière</span></div>
                <p className="text-xs font-bold text-violet-900">{s.cours.filiere?.nom || '—'}</p>
                <p className="text-xs text-violet-700">{s.cours.filiere?.code || '—'}</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                <div className="flex items-center gap-1 text-blue-700 mb-1"><BookOpen className="w-3 h-3" /><span className="text-[10px] font-semibold uppercase tracking-wide">Option</span></div>
                <p className="text-xs font-bold text-blue-900">{s.cours.options?.nom || '—'}</p>
                <p className="text-xs text-blue-700">{s.cours.options?.code || '—'}</p>
              </div>
              <div className="bg-rose-50 rounded-lg p-3 border border-rose-100">
                <div className="flex items-center gap-1 text-rose-700 mb-1"><Tag className="w-3 h-3" /><span className="text-[10px] font-semibold uppercase tracking-wide">Niveau</span></div>
                <p className="text-xs font-bold text-rose-900">{s.cours.niveau}</p>
                <p className="text-xs text-rose-700">Semestre {s.cours.semestre}</p>
              </div>
            </div>
            {/* Cours participants (séance mutualisée) */}
            {(s.coursParticipants?.length ?? 0) > 1 && (
              <div className="px-5 pb-2">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className="px-1.5 py-0.5 text-[10px] bg-slate-800 text-white rounded font-semibold">SÉANCE MUTUALISÉE</span>
                    <span className="text-xs text-gray-500">{s.coursParticipants!.length} cours / options participent</span>
                  </div>
                  <div className="space-y-1">
                    {s.coursParticipants!.map(c => (
                      <div key={c.id} className="flex items-center gap-2 text-xs text-gray-700">
                        <BookOpen className="w-3 h-3 text-slate-400" />
                        <span className="font-medium">{c.code}</span>
                        <span className="text-gray-400">·</span>
                        <span>{c.options?.nom ?? c.filiere?.nom ?? '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {/* Actions */}
            <div className="px-5 pb-5 border-t pt-4 space-y-3">
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => { setShowDupForm(v => !v); setDupResult(null); setDupEndDate(''); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs rounded-lg hover:bg-slate-800 font-medium">
                  <Copy className="w-3.5 h-3.5" /> Dupliquer
                </button>
                {canEdit && (
                  <button onClick={() => setShowEditModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 text-white text-xs rounded-lg hover:bg-slate-600 font-medium">
                    <Edit3 className="w-3.5 h-3.5" /> Modifier la séance
                  </button>
                )}
              </div>
              {/* Inline duplicate form */}
              {showDupForm && (
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 space-y-2">
                  <label className="block text-xs font-medium text-gray-700">Répéter jusqu'au :</label>
                  <input type="date" min={nextWeekMin} value={dupEndDate}
                    onChange={e => { setDupEndDate(e.target.value); setDupResult(null); }}
                    className="text-xs border border-gray-300 rounded px-2 py-1" />
                  {dupEndDate && getDupSessionDates().length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {getDupSessionDates().map((d, i) => (
                        <span key={i} className="text-xs bg-gray-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                          S+{i + 1} · {new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                        </span>
                      ))}
                    </div>
                  )}
                  {dupResult
                    ? <div className="flex items-center gap-1 text-xs text-green-700"><CheckCircle className="w-3.5 h-3.5" />{dupResult}</div>
                    : (
                      <button onClick={handleDuplicateSession} disabled={!dupEndDate || dupLoading}
                        className="px-3 py-1 bg-slate-900 text-white text-xs rounded hover:bg-slate-800 disabled:opacity-50 font-medium">
                        {dupLoading ? 'En cours...' : 'Dupliquer'}
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ── Main render ───────────────────────────────────────────────────────────────

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Emploi du Temps</h1>
        <p className="text-sm text-gray-500 mt-0.5 capitalize">
          {view === 'grid' ? formatWeekRange(weekStart) : formatMonthYear(monthStart)}
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center gap-1.5 mb-3 text-sm font-semibold text-gray-700">
          <Filter className="w-4 h-4 text-slate-700" /> Filtres
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Filière</label>
            <select value={selectedFiliere} onChange={e => handleFiliereChange(e.target.value)} disabled={!!selectedSalle}
              className="w-full text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white disabled:bg-gray-100 disabled:text-gray-400 focus:ring-2 focus:ring-slate-400 outline-none">
              <option value="">-- Choisir --</option>
              {filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Option</label>
            <select value={selectedOption} onChange={e => setSelectedOption(e.target.value)} disabled={!!selectedSalle || !selectedFiliere}
              className="w-full text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white disabled:bg-gray-100 disabled:text-gray-400 focus:ring-2 focus:ring-slate-400 outline-none">
              <option value="">-- Choisir --</option>
              {filteredOptionsForSelect.map(o => <option key={o.id} value={o.id}>{o.nom}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Niveau</label>
            <select value={selectedNiveau} onChange={e => setSelectedNiveau(e.target.value)} disabled={!!selectedSalle}
              className="w-full text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white disabled:bg-gray-100 disabled:text-gray-400 focus:ring-2 focus:ring-slate-400 outline-none">
              <option value="">-- Choisir --</option>
              {niveaux.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Salle</label>
            <select value={selectedSalle} onChange={e => handleSalleChange(e.target.value)}
              className="w-full text-xs border border-gray-300 rounded-lg px-2 py-1.5 bg-white focus:ring-2 focus:ring-slate-400 outline-none">
              <option value="">-- Choisir --</option>
              {rooms.map(r => <option key={r.id} value={r.id}>{r.nom}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Stats cards (only when filter active) */}
      {hasFilter && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            <p className="text-sm font-medium text-gray-500 mt-1">Total séances</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{stats.planifie}</p>
            <p className="text-sm font-medium text-gray-500 mt-1">Planifiées</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{stats.active}</p>
            <p className="text-sm font-medium text-gray-500 mt-1">En cours / Terminées</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{stats.annule}</p>
            <p className="text-sm font-medium text-gray-500 mt-1">Annulées</p>
          </div>
        </div>
      )}

      {/* Message si aucun filtre sélectionné */}
      {!hasFilter ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
          <LayoutGrid className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-700 font-semibold">Sélectionnez un filtre pour afficher l'emploi du temps</p>
          <p className="text-xs text-gray-400 mt-2">
            Choisissez une <strong>salle</strong>, ou renseignez les trois champs&nbsp;
            <strong>Filière + Option + Niveau</strong>.
          </p>
        </div>
      ) : (
        view === 'grid' ? <GridView /> : <MonthView />
      )}

      {/* Context menu */}
      {contextMenu && (
        <div
          style={{ position: 'fixed', left: contextMenu.x, top: contextMenu.y, zIndex: 9999 }}
          className="bg-white rounded-lg shadow-xl border border-gray-200 py-1 min-w-[180px]"
          onClick={e => e.stopPropagation()}>
          <button onClick={handleContextMenuAdd}
            className="flex items-center gap-2 w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
            <Plus className="w-4 h-4 text-slate-700" /> Ajouter une séance
          </button>
        </div>
      )}

      {/* Detail modal */}
      <DetailModal />

      {/* Add session modal */}
      {showAddModal && (
        <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Ajouter une séance">
          <AddSessionForm
            onSubmit={handleAddSession}
            onCancel={() => setShowAddModal(false)}
            courses={courses as any[]}
            rooms={rooms}
            options={options}
            initialDate={addInitial.date}
            initialHeureDebut={addInitial.hDebut}
            initialHeureFin={addInitial.hFin}
          />
        </Modal>
      )}

      {/* Edit session modal */}
      {showEditModal && selectedSession && (
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Modifier la séance">
          <EditSessionForm
            sessionId={selectedSession.id}
            initialSession={selectedSession}
            courses={courses as any[]}
            rooms={rooms}
            options={options}
            onSubmit={handleEditSession}
            onCancel={() => setShowEditModal(false)}
          />
        </Modal>
      )}

      {/* Duplicate week modal */}
      {showDupWeekModal && (
        <Modal isOpen={showDupWeekModal} onClose={() => setShowDupWeekModal(false)} title="Dupliquer la semaine">
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Répéter les <strong>{weekSessionsCount}</strong> séance(s) de la semaine du{' '}
              <strong>{weekStart.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</strong> chaque semaine jusqu'au :
            </p>
            <input type="date"
              min={(() => { const d = new Date(weekStart); d.setDate(d.getDate() + 7); return toDateStr(d); })()}
              value={dupWeekEndDate}
              onChange={e => { setDupWeekEndDate(e.target.value); setDupWeekResult(null); }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            {dupWeekEndDate && getDupWeekPreview().length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <p className="text-xs text-gray-500 mb-2 font-medium">Aperçu des semaines :</p>
                <div className="flex flex-wrap gap-1">
                  {getDupWeekPreview().map((p, i) => (
                    <span key={i} className="text-xs bg-gray-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                      {p.label} · {p.date}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {dupWeekResult
              ? (
                <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 p-3 rounded-lg border border-green-200">
                  <CheckCircle className="w-4 h-4" /> {dupWeekResult}
                </div>
              )
              : (
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button onClick={() => setShowDupWeekModal(false)}
                    className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                    Annuler
                  </button>
                  <button onClick={handleDuplicateWeek}
                    disabled={!dupWeekEndDate || dupWeekLoading || weekSessionsCount === 0}
                    className="px-4 py-2 text-sm text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 font-medium">
                    {dupWeekLoading ? 'Duplication...' : 'Dupliquer'}
                  </button>
                </div>
              )}
          </div>
        </Modal>
      )}
    </div>
  );
}
