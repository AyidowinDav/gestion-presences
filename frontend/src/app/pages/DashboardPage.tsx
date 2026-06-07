import { useEffect, useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import {
  Users, GraduationCap, BookOpen, Calendar, RefreshCw, AlertCircle,
  TrendingUp, PieChart as PieIcon, AlertTriangle, CalendarDays, BarChart3,
  Grid3x3, Clock, Activity, Layers,
} from 'lucide-react';
import apiService from '../services/api';

/* ─────────────────────────── Palette (sobre, mono-teinte) ─────────────────────────── */
const COL = { present: '#334155', retard: '#94a3b8', absent: '#e2e8f0' };
const GRID = '#f1f5f9';
const barColor = (t: number) => (t >= 85 ? '#1e293b' : t >= 70 ? '#475569' : t >= 50 ? '#94a3b8' : '#cbd5e1');
const absShades = ['#1e293b', '#334155', '#475569', '#52617a', '#64748b', '#7c8aa0', '#94a3b8', '#aab6c7', '#c2ccd9', '#cbd5e1'];
const NIVEAUX = ['L1', 'L2', 'L3', 'M1', 'M2'];

// Structure vide : le dashboard s'affiche instantanément (zéros) puis se remplit,
// comme les autres pages — pas d'écran de chargement bloquant.
const EMPTY_DASH = {
  stats: {
    totalEtudiants: 0, totalEnseignants: 0, totalCours: 0, totalSeances: 0,
    seancesAujourdhuiCount: 0, tauxPresenceGlobal: 0, tauxPresence30j: 0,
    presenceBreakdown: { present: 0, retard: 0, absent: 0 },
    weekly: { totalPresent: 0, totalRetard: 0, totalAbsent: 0, absenceRate: 0, studentLateRate: 0, teacherLateCount: 0 },
  },
  sessionsToday: [], recentActivities: [], monthlyStats: [], filiereStats: [],
  topCours: [], weeklyTrend: [], byDay: [], riskDistribution: [],
  byNiveau: [], topAbsent: [], heatmap: [],
};

const fmtDate = (s?: string) =>
  s ? new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : '';

/* ─────────────────────────── Composants helper ─────────────────────────── */
function StatCard({ label, value, icon: Icon }: { label: string; value: number | string; icon: any }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
        <Icon className="w-6 h-6 text-slate-700" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-xs text-gray-400 mt-1">{label}</p>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title, sub }: { icon: any; title: string; sub?: string }) {
  return (
    <div className="flex items-start gap-2 mb-4">
      <Icon className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
      <div>
        <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">{title}</h3>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function StatusBadge({ statut }: { statut: string }) {
  const label =
    statut === 'present' ? 'Présent' : statut === 'retard' ? 'Retard' : statut === 'absent' ? 'Absent' : statut;
  return <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-slate-800">{label}</span>;
}

function SimpleBar({ value, label, showPct = true }: { value: number; label: string; showPct?: boolean }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-600">{label}</span>
        {showPct && <span className="text-slate-700 font-medium">{value}%</span>}
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.min(value, 100)}%`, background: barColor(value) }} />
      </div>
    </div>
  );
}

function CustomTrendTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-2 text-xs">
      <p className="font-medium text-gray-700 mb-1">Semaine du {fmtDate(label)}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-gray-600">
          <span style={{ color: p.color }}>■</span> {p.name} : {p.value}
        </p>
      ))}
    </div>
  );
}

const Card = ({ className = '', children }: { className?: string; children: React.ReactNode }) => (
  <div className={`bg-white border border-gray-200 rounded-xl shadow-sm p-5 ${className}`}>{children}</div>
);

/* ─────────────────────────── Page ─────────────────────────── */
export default function DashboardPage() {
  const [data, setData] = useState<any>(EMPTY_DASH);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = async (force = false) => {
    try {
      setRefreshing(true);
      setError('');
      const d = await apiService.getDashboardStats(force);
      if (d?.error) throw new Error(d.details || d.error);
      setData(d);
    } catch (e: any) {
      setError(e?.message || 'Erreur lors du chargement du tableau de bord');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const stats = data.stats;
  const bd = stats.presenceBreakdown;
  const donut = [
    { name: 'Présents', value: bd.present, color: COL.present },
    { name: 'Retards', value: bd.retard, color: COL.retard },
    { name: 'Absents', value: bd.absent, color: COL.absent },
  ];
  const heatFilieres: string[] = Array.from(new Set((data.heatmap || []).map((h: any) => h.filiere)));
  const heatLookup: Record<string, Record<string, number>> = {};
  (data.heatmap || []).forEach((h: any) => {
    (heatLookup[h.filiere] ||= {})[h.niveau] = h.taux;
  });
  const heatBg = (t: number | undefined) =>
    t == null ? 'bg-gray-50 text-gray-300'
      : t >= 85 ? 'bg-slate-900 text-white'
        : t >= 70 ? 'bg-slate-300 text-slate-800'
          : t >= 50 ? 'bg-gray-100 text-slate-700'
            : 'bg-gray-50 text-gray-400';

  const sessionBadge = (s: string) =>
    s === 'en_cours' ? 'bg-slate-900 text-white'
      : s === 'annule' ? 'bg-gray-100 text-gray-400 line-through'
        : 'bg-gray-100 text-slate-700';
  const sessionLabel = (s: string) =>
    s === 'en_cours' ? 'En cours' : s === 'terminee' ? 'Terminé' : s === 'annule' ? 'Annulé' : 'Planifié';

  return (
    <div className="space-y-6 pb-10">
      {/* ── 1. En-tête ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Administrateur</h1>
          <p className="text-sm text-gray-500">Vue d'ensemble des présences et de l'activité pédagogique</p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Actualiser
        </button>
      </div>

      {/* Bannière d'erreur non bloquante */}
      {error && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex items-center gap-2 text-sm text-slate-700">
          <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
          {error}
          <button onClick={() => load(true)} className="ml-auto text-slate-900 font-medium hover:underline">Réessayer</button>
        </div>
      )}

      {/* ── 2. KPI cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Étudiants actifs" value={stats.totalEtudiants} icon={GraduationCap} />
        <StatCard label="Enseignants" value={stats.totalEnseignants} icon={Users} />
        <StatCard label="Cours" value={stats.totalCours} icon={BookOpen} />
        <StatCard label="Séances" value={stats.totalSeances} icon={Calendar} />
      </div>

      {/* ── 3. Taux global · Donut · Risque ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <SectionTitle icon={TrendingUp} title="Taux de présence" sub="Global et 30 derniers jours" />
          <div className="space-y-4">
            <SimpleBar value={stats.tauxPresenceGlobal} label="Global (tout l'historique)" />
            <SimpleBar value={stats.tauxPresence30j} label="30 derniers jours" />
          </div>
          <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-gray-100 text-center">
            <div>
              <p className="text-lg font-bold" style={{ color: COL.present }}>{bd.present.toLocaleString('fr-FR')}</p>
              <p className="text-xs text-gray-400">Présents</p>
            </div>
            <div>
              <p className="text-lg font-bold" style={{ color: COL.retard }}>{bd.retard.toLocaleString('fr-FR')}</p>
              <p className="text-xs text-gray-400">Retards</p>
            </div>
            <div>
              <p className="text-lg font-bold text-slate-400">{bd.absent.toLocaleString('fr-FR')}</p>
              <p className="text-xs text-gray-400">Absents</p>
            </div>
          </div>
        </Card>

        <Card>
          <SectionTitle icon={PieIcon} title="Répartition" sub="Tous les pointages étudiants" />
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={donut} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {donut.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip formatter={(v: any, n: any) => [Number(v).toLocaleString('fr-FR'), n]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            {donut.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: d.color }} /> {d.name}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle icon={AlertTriangle} title="Étudiants à risque" sub="Selon le taux de présence personnel" />
          <div className="space-y-3 mt-1">
            {data.riskDistribution.map((r: any) => {
              const totalStud = data.riskDistribution.reduce((a: number, x: any) => a + x.value, 0) || 1;
              const pct = Math.round((r.value / totalStud) * 100);
              return (
                <div key={r.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">{r.label}</span>
                    <span className="text-slate-700 font-medium">{r.value}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: r.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* ── 4. Tendance 8 semaines ── */}
      <Card>
        <SectionTitle icon={Activity} title="Tendance des 8 dernières semaines" sub="Présents (trait plein) vs absents (tirets)" />
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data.weeklyTrend} margin={{ top: 5, right: 20, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
            <XAxis dataKey="semaine" tickFormatter={fmtDate} tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
            <Tooltip content={<CustomTrendTooltip />} />
            <Line type="monotone" dataKey="presents" name="Présents" stroke={COL.present} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="absents" name="Absents" stroke={COL.retard} strokeWidth={2} strokeDasharray="5 5" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* ── 5. Jours de la semaine · Niveaux ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <SectionTitle icon={CalendarDays} title="Présence par jour" sub="Intensité = taux de présence" />
          <div className="space-y-3 mt-1">
            {data.byDay.map((d: any) => (
              <div key={d.jour} className="flex items-center gap-3">
                <span className="w-8 text-xs text-gray-500 shrink-0">{d.jour}</span>
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${d.taux}%`, background: barColor(d.taux) }} />
                </div>
                <span className="w-12 text-right text-xs text-slate-700 font-medium shrink-0">{d.taux}%</span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3 mt-4 pt-3 border-t border-gray-100 text-xs text-gray-400">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: '#1e293b' }} />≥85%</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: '#475569' }} />≥70%</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: '#94a3b8' }} />≥50%</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: '#cbd5e1' }} />&lt;50%</span>
          </div>
        </Card>

        <Card>
          <SectionTitle icon={Layers} title="Présence par niveau" sub="Objectif de référence : 80%" />
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data.byNiveau} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis dataKey="niveau" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip formatter={(v: any) => [`${v}%`, 'Taux']} />
              <ReferenceLine y={80} stroke="#94a3b8" strokeDasharray="4 4" />
              <Bar dataKey="taux" radius={[4, 4, 0, 0]}>
                {data.byNiveau.map((d: any, i: number) => <Cell key={i} fill={barColor(d.taux)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* ── 6. Top absentéisme · Évolution mensuelle ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <SectionTitle icon={BarChart3} title="Top 10 cours · absentéisme" sub="Taux d'absence par cours (volume > 50)" />
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.topAbsent} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis type="category" dataKey="code" width={80} tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip formatter={(v: any) => [`${v}%`, 'Absentéisme']} />
              <Bar dataKey="tauxAbs" radius={[0, 4, 4, 0]}>
                {data.topAbsent.map((_: any, i: number) => <Cell key={i} fill={absShades[Math.min(i, absShades.length - 1)]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle icon={TrendingUp} title="Évolution mensuelle" sub="Présents vs absents (6 mois)" />
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.monthlyStats} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip formatter={(v: any, n: any) => [Number(v).toLocaleString('fr-FR'), n]} />
              <Bar dataKey="presents" name="Présents" stackId="a" fill={COL.present} radius={[0, 0, 0, 0]} />
              <Bar dataKey="absents" name="Absents" stackId="a" fill={COL.absent} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* ── 7. Heatmap filière × niveau ── */}
      <Card>
        <SectionTitle icon={Grid3x3} title="Taux de présence · filière × niveau" sub="Croisement des taux par filière et niveau" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left text-xs font-semibold text-gray-500 px-3 py-2">Filière</th>
                {NIVEAUX.map((n) => <th key={n} className="text-center text-xs font-semibold text-gray-500 px-3 py-2">{n}</th>)}
              </tr>
            </thead>
            <tbody>
              {heatFilieres.map((f) => (
                <tr key={f} className="border-t border-gray-100">
                  <td className="px-3 py-2 text-gray-700 font-medium whitespace-nowrap">{f}</td>
                  {NIVEAUX.map((n) => {
                    const t = heatLookup[f]?.[n];
                    return (
                      <td key={n} className="px-2 py-2 text-center">
                        <span className={`inline-block min-w-[44px] px-2 py-1 rounded text-xs font-medium ${heatBg(t)}`}>
                          {t != null ? `${t}%` : '—'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-3 mt-4 pt-3 border-t border-gray-100 text-xs text-gray-400">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-900" />≥85%</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-300" />70–85%</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-100 border border-gray-200" />50–70%</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-50 border border-gray-200" />&lt;50%</span>
        </div>
      </Card>

      {/* ── 8. Séances du jour · Dernières présences ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <SectionTitle icon={Clock} title="Séances du jour" sub={`${data.sessionsToday.length} séance(s) aujourd'hui`} />
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.sessionsToday.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">Aucune séance programmée aujourd'hui.</p>
            )}
            {data.sessionsToday.map((s: any) => (
              <div key={s.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-100 hover:bg-gray-50">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{s.cours}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {s.niveau} · {s.heureDebut}–{s.heureFin} · {s.salle} · {s.enseignant}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-700 font-medium">{s.nbPresents}/{s.nbTotal}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${sessionBadge(s.statut)}`}>{sessionLabel(s.statut)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionTitle icon={Activity} title="Dernières présences" sub="10 derniers pointages étudiants" />
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.recentActivities.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">Aucune présence récente.</p>
            )}
            {data.recentActivities.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-100">
                <div className="min-w-0">
                  <p className="text-sm text-gray-800 truncate">{a.message}</p>
                  <p className="text-xs text-gray-400">{fmtDate(a.date)} · {a.heure} · {a.mode}</p>
                </div>
                <StatusBadge statut={a.statut} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
