import { useState, useEffect, useRef, useCallback } from 'react';
import {
  FileText, Download, Filter, TrendingUp, Calendar, Users, Clock,
  AlertTriangle, BarChart2, Search, Mail, ChevronDown, Eye, X,
} from 'lucide-react';
import apiService from '../services/api';
import { useAppData } from '../context/AppDataContext';

// ─── Types ────────────────────────────────────────────────────────────────────

type PeriodType = 'day' | 'week' | 'month' | 'semester' | 'custom';
type ReportMode = 'export' | 'grid' | 'student-detail' | 'at-risk' | 'teacher-hours';

interface Actor { id: number; type: 'student' | 'teacher'; label: string; sub: string }

interface EmailConfig {
  enabled: boolean;
  recipients: string[];
  reportType: string;
  format: string;
  threshold: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const pad = (n: number) => String(n).padStart(2, '0');
const fmtDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function computeRange(type: PeriodType, value = ''): { start: string; end: string } {
  const now = new Date();
  switch (type) {
    case 'day': {
      const d = value || fmtDate(now);
      return { start: d, end: d };
    }
    case 'week': {
      const base = value ? new Date(value) : now;
      const dow = base.getDay() === 0 ? 6 : base.getDay() - 1;
      const mon = new Date(base); mon.setDate(base.getDate() - dow);
      const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      return { start: fmtDate(mon), end: fmtDate(sun) };
    }
    case 'month': {
      const [y, m] = (value || `${now.getFullYear()}-${pad(now.getMonth() + 1)}`).split('-');
      const last = new Date(parseInt(y), parseInt(m), 0).getDate();
      return { start: `${y}-${m}-01`, end: `${y}-${m}-${pad(last)}` };
    }
    case 'semester': {
      const mo = now.getMonth() + 1; const yr = now.getFullYear();
      if (mo >= 9)  return { start: `${yr}-09-01`, end: `${yr + 1}-01-31` };
      if (mo <= 1)  return { start: `${yr - 1}-09-01`, end: `${yr}-01-31` };
      return { start: `${yr}-02-01`, end: `${yr}-06-30` };
    }
    default: return { start: '', end: '' };
  }
}

const CELL_COLORS: Record<string, string> = {
  P:  'bg-gray-100 text-slate-800',
  R:  'bg-amber-100 text-amber-800',
  A:  'bg-red-100 text-red-700',
  SA: 'bg-orange-100 text-orange-800',
};

const MODE_TABS: { id: ReportMode; label: string; icon: React.ElementType }[] = [
  { id: 'export',         label: 'Export fichier',      icon: Download       },
  { id: 'grid',           label: 'Grille P/A/R',        icon: BarChart2      },
  { id: 'student-detail', label: 'Détail étudiant',     icon: Eye            },
  { id: 'at-risk',        label: 'Étudiants à risque',  icon: AlertTriangle  },
  { id: 'teacher-hours',  label: 'Heures enseignants',  icon: Clock          },
];

const EXPORT_TYPES = [
  { id: 'attendance-rate',   label: 'Taux de présence',       icon: TrendingUp },
  { id: 'student-attendance',label: 'Présences par étudiant', icon: Users      },
  { id: 'course-attendance', label: 'Présences par cours',    icon: Calendar   },
  { id: 'monthly-summary',   label: 'Résumé mensuel',         icon: FileText   },
  { id: 'teacher-hours',     label: 'Heures enseignants',     icon: Clock      },
  { id: 'at-risk',           label: 'Étudiants à risque',     icon: AlertTriangle },
];

// ─── Composant principal ──────────────────────────────────────────────────────

export default function ReportsPage() {
  const { data: appData } = useAppData();

  // Période
  const [periodType,  setPeriodType]  = useState<PeriodType>('custom');
  const [periodValue, setPeriodValue] = useState('');
  const [customStart, setCustomStart] = useState('');
  const [customEnd,   setCustomEnd]   = useState('');

  // Structure
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedNiveau,  setSelectedNiveau]  = useState('');
  const [selectedCours,   setSelectedCours]   = useState('');

  // Acteur
  const [actorType,    setActorType]    = useState<'student' | 'teacher' | ''>('');
  const [actorSearch,  setActorSearch]  = useState('');
  const [actorResults, setActorResults] = useState<Actor[]>([]);
  const [selectedActor,setSelectedActor] = useState<Actor | null>(null);
  const [actorLoading, setActorLoading] = useState(false);

  // Statut & seuil
  const [filterStatut, setFilterStatut] = useState('');
  const [threshold,    setThreshold]    = useState(30);

  // Mode & résultats
  const [mode,       setMode]       = useState<ReportMode>('export');
  const [exportType, setExportType] = useState('attendance-rate');
  const [exportFmt,  setExportFmt]  = useState('pdf');
  const [reportData, setReportData] = useState<any>(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [generating, setGenerating] = useState(false);

  // Email
  const [emailConfig,    setEmailConfig]    = useState<EmailConfig>({ enabled: false, recipients: [], reportType: 'attendance-rate', format: 'pdf', threshold: 30 });
  const [showEmail,      setShowEmail]      = useState(false);
  const [recipientInput, setRecipientInput] = useState('');
  const [emailSaving,    setEmailSaving]    = useState(false);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Charger la config email au démarrage
  useEffect(() => {
    apiService.getEmailReportConfig().then(c => { setEmailConfig(c); setRecipientInput(c.recipients.join('\n')); }).catch(() => {});
  }, []);

  // Recherche d'acteurs avec debounce
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (actorSearch.length < 2) { setActorResults([]); return; }
    searchTimer.current = setTimeout(async () => {
      setActorLoading(true);
      try {
        const results = await apiService.searchReportActors(actorSearch, actorType || 'all');
        setActorResults(results);
      } catch { setActorResults([]); }
      finally { setActorLoading(false); }
    }, 300);
  }, [actorSearch, actorType]);

  const getDateRange = useCallback(() => {
    if (periodType === 'custom') return { start: customStart, end: customEnd };
    return computeRange(periodType, periodValue);
  }, [periodType, periodValue, customStart, customEnd]);

  const buildCommonParams = () => {
    const { start, end } = getDateRange();
    return {
      period_type:       periodType,
      period_value:      periodValue || undefined,
      startDate:         start || undefined,
      endDate:           end || undefined,
      filiere_id:        selectedFiliere || undefined,
      niveau:            selectedNiveau || undefined,
      cours_id:          selectedCours || undefined,
      actor_type:        actorType || undefined,
      actor_id:          selectedActor?.id ? String(selectedActor.id) : undefined,
      statut:            filterStatut || undefined,
      absence_threshold: threshold,
    };
  };

  const handleDisplay = async () => {
    setError(''); setReportData(null); setLoading(true);
    try {
      const dataType = mode === 'teacher-hours' ? 'teacher-hours' : mode === 'at-risk' ? 'at-risk' : mode === 'student-detail' ? 'student-detail' : 'grid';
      const result = await apiService.getReportData({ ...buildCommonParams(), type: dataType });
      if (result.error) throw new Error(result.error);
      setReportData(result);
    } catch (e: any) {
      setError(e.message || 'Erreur lors de la génération');
    } finally { setLoading(false); }
  };

  const handleExport = async () => {
    setError(''); setGenerating(true);
    try {
      const { start, end } = getDateRange();
      const resp = await apiService.generateReport({
        type: exportType, startDate: start, endDate: end, format: exportFmt,
        filiere: selectedFiliere || undefined, niveau: selectedNiveau || undefined,
      });
      const link = document.createElement('a');
      link.href = resp.downloadUrl; link.download = resp.filename;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(resp.downloadUrl), 5000);
    } catch (e: any) {
      setError(e.message || 'Erreur lors de l\'export');
    } finally { setGenerating(false); }
  };

  const handleSaveEmailConfig = async () => {
    setEmailSaving(true);
    try {
      const recipients = recipientInput.split('\n').map(s => s.trim()).filter(Boolean);
      const cfg: EmailConfig = { ...emailConfig, recipients };
      await apiService.saveEmailReportConfig(cfg);
      setEmailConfig(cfg);
    } catch (e: any) {
      setError(e.message || 'Erreur sauvegarde config email');
    } finally { setEmailSaving(false); }
  };

  // ── Rendu des vues de données ───────────────────────────────────────────────

  const renderGrid = () => {
    if (!reportData || reportData.type !== 'grid') return null;
    const { columns, rows, classRate } = reportData;
    if (!columns.length) return <p className="text-gray-500 text-center py-8">Aucune séance pour cette période / classe.</p>;

    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">Taux moyen de la classe :</span>
            <span className={`text-2xl font-bold ${classRate >= 75 ? 'text-slate-800' : classRate >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{classRate}%</span>
          </div>
          <div className="flex gap-3 text-xs">
            {[['P','Présent','bg-gray-100 text-slate-800'],['R','Retard','bg-amber-100 text-amber-800'],['A','Absent','bg-red-100 text-red-700'],['SA','Sortie antic.','bg-orange-100 text-orange-800']].map(([k,l,c])=>(
              <span key={k} className={`px-2 py-0.5 rounded font-bold ${c}`}>{k} = {l}</span>
            ))}
          </div>
        </div>
        <div className="overflow-auto max-h-[60vh] border border-gray-200 rounded-lg">
          <table className="text-xs border-collapse min-w-full">
            <thead className="sticky top-0 z-10 bg-slate-900 text-white">
              <tr>
                <th className="sticky left-0 z-20 bg-slate-900 px-3 py-2 text-left whitespace-nowrap min-w-[160px]">Étudiant</th>
                {columns.map((c: any) => (
                  <th key={c.id} className="px-2 py-2 text-center whitespace-nowrap min-w-[60px]" title={c.cours}>
                    <div>{c.label}</div>
                    <div className="text-slate-400 text-[10px] truncate max-w-[55px]">{c.cours}</div>
                  </th>
                ))}
                <th className="px-3 py-2 text-center whitespace-nowrap bg-slate-800">Taux</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row: any) => (
                <tr key={row.id} className="hover:bg-gray-50 border-b border-gray-100">
                  <td className="sticky left-0 bg-white px-3 py-2 border-r border-gray-200 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{row.prenom} {row.nom}</div>
                    <div className="text-gray-400 text-[10px]">{row.matricule}</div>
                  </td>
                  {columns.map((c: any) => {
                    const code = row.cells[c.id] || 'A';
                    return (
                      <td key={c.id} className="px-1 py-1.5 text-center">
                        <span className={`inline-block w-7 h-6 leading-6 text-center rounded text-[11px] font-bold ${CELL_COLORS[code] || 'bg-gray-100 text-gray-600'}`}>{code}</span>
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 text-center font-bold text-sm">
                    <span className={row.stats.rate >= 75 ? 'text-slate-800' : row.stats.rate >= 50 ? 'text-amber-600' : 'text-red-600'}>{row.stats.rate}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="text-gray-500 text-center py-8">Aucun étudiant trouvé pour ces filtres.</p>}
      </div>
    );
  };

  const renderStudentDetail = () => {
    if (!reportData || reportData.type !== 'student-detail') return null;
    const { student, summary, history } = reportData;

    return (
      <div className="space-y-6">
        {/* Fiche étudiant */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-wrap gap-6">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Étudiant</p>
            <p className="text-xl font-bold text-gray-900">{student.prenom} {student.nom}</p>
            <p className="text-sm text-gray-600">{student.matricule}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Classe</p>
            <p className="font-semibold text-gray-900">{student.classe}</p>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Séances suivies', value: summary.totalSessions, color: 'text-slate-800' },
            { label: 'Taux d\'assiduité', value: `${summary.attendanceRate}%`, color: summary.attendanceRate >= 75 ? 'text-green-600' : summary.attendanceRate >= 50 ? 'text-amber-600' : 'text-red-600' },
            { label: 'H. prévues', value: `${summary.totalPlannedHours}h`, color: 'text-slate-700' },
            { label: 'H. effectives', value: `${summary.effectiveHours}h`, color: 'text-slate-700' },
            { label: 'Présences', value: summary.presents, color: 'text-green-600' },
            { label: 'Absences', value: summary.absents, color: 'text-red-600' },
            { label: 'Retards', value: summary.retards, color: 'text-amber-600' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-500 mb-1">{label}</p>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Historique détaillé */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Historique détaillé — entrées / sorties</h3>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  {['Cours','Salle','Date','H.Début','H.Fin','H.Scan','H.Sortie','Durée Eff.','Statut'].map(h => (
                    <th key={h} className="px-4 py-2 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {history.map((row: any, i: number) => (
                  <tr key={i} className={`hover:bg-gray-50 ${row.statut === 'absent' ? 'bg-red-50' : row.statut === 'retard' ? 'bg-amber-50' : ''}`}>
                    <td className="px-4 py-2 font-medium">{row.cours}</td>
                    <td className="px-4 py-2 text-gray-500">{row.salle}</td>
                    <td className="px-4 py-2 whitespace-nowrap">{row.date}</td>
                    <td className="px-4 py-2">{row.heureDebut}</td>
                    <td className="px-4 py-2">{row.heureFin}</td>
                    <td className="px-4 py-2 font-mono font-semibold text-slate-700">{row.heureEntree}</td>
                    <td className="px-4 py-2 font-mono font-semibold text-slate-700">{row.heureSortie}</td>
                    <td className="px-4 py-2">{row.dureeEffective}h</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        row.sortieAnticipee ? 'bg-orange-100 text-orange-800' :
                        row.statut === 'present' ? 'bg-green-100 text-green-800' :
                        row.statut === 'retard'  ? 'bg-amber-100 text-amber-800' :
                        'bg-red-100 text-red-800'}`}>
                        {row.sortieAnticipee ? 'Sortie antic.' : row.statut === 'present' ? 'Présent' : row.statut === 'retard' ? 'Retard' : 'Absent'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {history.length === 0 && <p className="text-gray-500 text-center py-8">Aucun enregistrement pour cette période.</p>}
          </div>
        </div>
      </div>
    );
  };

  const renderAtRisk = () => {
    if (!reportData || reportData.type !== 'at-risk') return null;
    const { students, courseAnalysis, classRate, threshold: th } = reportData;
    const atRiskCount = students.filter((s: any) => s.isAtRisk).length;

    return (
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Taux moyen classe</p>
            <p className={`text-2xl font-bold ${classRate >= 75 ? 'text-green-600' : classRate >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{classRate}%</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Étudiants total</p>
            <p className="text-2xl font-bold text-slate-800">{students.length}</p>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
            <p className="text-xs text-red-600 mb-1">À risque ({'>'}={th}% abs.)</p>
            <p className="text-2xl font-bold text-red-700">{atRiskCount}</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">Seuil d'alerte</p>
            <p className="text-2xl font-bold text-slate-700">{th}%</p>
          </div>
        </div>

        {/* Tableau étudiants */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Liste des étudiants (triés par taux d'absence)</h3>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  {['Étudiant','Matricule','Niveau','Filière','Présences','Absences','Retards','% Absence','Statut'].map(h => (
                    <th key={h} className="px-4 py-2 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {students.map((s: any) => (
                  <tr key={s.id} className={s.isAtRisk ? 'bg-red-50 hover:bg-red-100' : 'hover:bg-gray-50'}>
                    <td className="px-4 py-2 font-medium">{s.prenom} {s.nom}</td>
                    <td className="px-4 py-2 text-gray-500 font-mono text-xs">{s.matricule}</td>
                    <td className="px-4 py-2">{s.niveau}</td>
                    <td className="px-4 py-2 text-gray-500">{s.filiere}</td>
                    <td className="px-4 py-2 text-green-700">{s.presentCount}</td>
                    <td className="px-4 py-2 text-red-700 font-semibold">{s.absenceCount}</td>
                    <td className="px-4 py-2 text-amber-700">{s.retardCount}</td>
                    <td className="px-4 py-2">
                      <span className={`font-bold ${s.absenceRate >= th ? 'text-red-700' : 'text-gray-700'}`}>{s.absenceRate}%</span>
                    </td>
                    <td className="px-4 py-2">
                      {s.isAtRisk
                        ? <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800"><AlertTriangle className="w-3 h-3" />À RISQUE</span>
                        : <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">OK</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {students.length === 0 && <p className="text-gray-500 text-center py-8">Aucun étudiant trouvé.</p>}
          </div>
        </div>

        {/* Analyse par cours */}
        {courseAnalysis?.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Cours les plus sujets aux absences (top 5)</h3>
            <div className="space-y-2">
              {courseAnalysis.map((c: any, i: number) => (
                <div key={i} className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg p-3">
                  <span className="text-xs font-mono bg-gray-100 px-2 py-0.5 rounded">{c.code}</span>
                  <span className="flex-1 text-sm font-medium">{c.cours}</span>
                  <span className="text-xs text-gray-500">{c.sessions} séance{c.sessions > 1 ? 's' : ''}</span>
                  <div className="w-32 bg-gray-100 rounded-full h-2">
                    <div className="h-2 rounded-full bg-red-400" style={{ width: `${c.absenceRate}%` }} />
                  </div>
                  <span className={`text-sm font-bold min-w-[40px] text-right ${c.absenceRate >= th ? 'text-red-700' : 'text-gray-700'}`}>{c.absenceRate}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderTeacherHours = () => {
    if (!reportData || reportData.type !== 'teacher-hours') return null;
    const { rows } = reportData;

    return (
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-slate-900 text-white text-xs">
            <tr>
              {['Enseignant','Grade','Cours','H.Total','Date','H.Début','H.Fin','H.Scan','H.Sortie','Durée Eff.','H.Écoulées','H.Restantes','Statut'].map(h => (
                <th key={h} className="px-3 py-2 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row: any, i: number) => (
              <tr key={i} className={row.statut === 'Absent / Annulé' ? 'bg-red-50 text-red-800' : i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="px-3 py-2 font-medium whitespace-nowrap">{row.enseignant}</td>
                <td className="px-3 py-2 text-gray-500">{row.grade}</td>
                <td className="px-3 py-2 max-w-[160px] truncate" title={row.cours}>{row.cours}</td>
                <td className="px-3 py-2 text-center font-mono">{row.nbHeures}h</td>
                <td className="px-3 py-2 whitespace-nowrap">{row.date}</td>
                <td className="px-3 py-2">{row.heureDebut}</td>
                <td className="px-3 py-2">{row.heureFin}</td>
                <td className="px-3 py-2 font-semibold font-mono">{row.heureScan}</td>
                <td className="px-3 py-2 font-semibold font-mono">{row.heureSortie}</td>
                <td className="px-3 py-2 text-center">{row.dureeEff}h</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-700">{row.heuresEcoulees}h</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-500">{row.heuresRestantes}h</td>
                <td className="px-3 py-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${row.statut === 'Absent / Annulé' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>{row.statut}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="text-gray-500 text-center py-8">Aucun enseignant trouvé pour ces filtres.</p>}
      </div>
    );
  };

  // ── Rendu principal ──────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Rapports et Statistiques</h1>
          <p className="text-gray-600 mt-1">Générez et analysez les présences selon vos critères</p>
        </div>
        <button
          onClick={() => setShowEmail(!showEmail)}
          className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <Mail className="w-4 h-4" />
          Envoi auto (vendredi)
          {emailConfig.enabled && <span className="w-2 h-2 bg-green-500 rounded-full" />}
        </button>
      </div>

      {/* Config email */}
      {showEmail && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2"><Mail className="w-5 h-5" />Configuration email hebdomadaire</h2>
            <button onClick={() => setShowEmail(false)}><X className="w-5 h-5 text-gray-400" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 flex items-center gap-3">
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" checked={emailConfig.enabled} onChange={e => setEmailConfig(c => ({ ...c, enabled: e.target.checked }))} />
                <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-slate-400 rounded-full peer peer-checked:bg-slate-800 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
              </label>
              <span className="text-sm font-medium">{emailConfig.enabled ? 'Envoi automatique activé (chaque vendredi)' : 'Envoi automatique désactivé'}</span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Destinataires (un par ligne)</label>
              <textarea
                rows={4}
                value={recipientInput}
                onChange={e => setRecipientInput(e.target.value)}
                placeholder="admin@univ.fr&#10;direction@univ.fr"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none font-mono"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type de rapport</label>
                <select value={emailConfig.reportType} onChange={e => setEmailConfig(c => ({ ...c, reportType: e.target.value }))} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none">
                  {EXPORT_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Format</label>
                <div className="flex gap-4">
                  {['pdf','excel','csv'].map(f => (
                    <label key={f} className="flex items-center gap-1 cursor-pointer text-sm">
                      <input type="radio" name="emailFmt" value={f} checked={emailConfig.format === f} onChange={() => setEmailConfig(c => ({ ...c, format: f }))} />
                      {f.toUpperCase()}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Seuil d'alerte absences</label>
                <div className="flex items-center gap-2">
                  <input type="range" min={10} max={80} step={5} value={emailConfig.threshold} onChange={e => setEmailConfig(c => ({ ...c, threshold: parseInt(e.target.value) }))} className="flex-1" />
                  <span className="text-sm font-bold w-12 text-right">{emailConfig.threshold}%</span>
                </div>
              </div>
            </div>
            <div className="md:col-span-2 flex items-center gap-3">
              <button onClick={handleSaveEmailConfig} disabled={emailSaving} className="px-5 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50">
                {emailSaving ? 'Sauvegarde…' : 'Enregistrer la configuration'}
              </button>
              <p className="text-xs text-gray-500">Le rapport est envoyé automatiquement chaque vendredi via la commande Symfony <code className="bg-gray-100 px-1 rounded">app:reports:send-weekly</code>.</p>
            </div>
          </div>
        </div>
      )}

      {/* Filtres */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-slate-700" />
          <h2 className="text-lg font-semibold text-gray-900">Filtres</h2>
        </div>

        {/* ── Période ── */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Période</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {([['day','Jour'],['week','Semaine'],['month','Mois'],['semester','Semestre'],['custom','Personnalisé']] as [PeriodType,string][]).map(([id, label]) => (
              <button
                key={id}
                onClick={() => { setPeriodType(id); setPeriodValue(''); }}
                className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${periodType === id ? 'bg-slate-900 text-white border-slate-900' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
              >{label}</button>
            ))}
          </div>
          {periodType === 'custom' && (
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              <div><label className="text-xs text-gray-600">Début</label><input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none" /></div>
              <div><label className="text-xs text-gray-600">Fin</label><input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none" /></div>
            </div>
          )}
          {periodType === 'day' && (
            <input type="date" value={periodValue} onChange={e => setPeriodValue(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none" />
          )}
          {periodType === 'week' && (
            <div className="flex items-center gap-2">
              <input type="date" value={periodValue} onChange={e => setPeriodValue(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none" />
              {periodValue && <span className="text-xs text-gray-500">→ {computeRange('week', periodValue).start} – {computeRange('week', periodValue).end}</span>}
            </div>
          )}
          {periodType === 'month' && (
            <input type="month" value={periodValue} onChange={e => setPeriodValue(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none" />
          )}
          {periodType === 'semester' && (
            <p className="text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded-lg inline-block">
              {(() => { const { start, end } = computeRange('semester'); return `${start} → ${end}`; })()}
            </p>
          )}
        </div>

        {/* ── Structure pédagogique ── */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Structure pédagogique</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-gray-600">Filière</label>
              <select value={selectedFiliere} onChange={e => { setSelectedFiliere(e.target.value); setSelectedCours(''); }} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none">
                <option value="">Toutes les filières</option>
                {appData.filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-600">Niveau</label>
              <select value={selectedNiveau} onChange={e => setSelectedNiveau(e.target.value)} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none">
                <option value="">Tous les niveaux</option>
                {['L1','L2','L3','M1','M2'].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-600">Cours / Matière</label>
              <select value={selectedCours} onChange={e => setSelectedCours(e.target.value)} className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none">
                <option value="">Tous les cours</option>
                {appData.courses.map(c => <option key={c.id} value={c.id}>{c.intitule}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* ── Acteur ── */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Acteur (optionnel)</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {([['','Tous'],['student','Étudiant'],['teacher','Enseignant']] as [string,string][]).map(([id, label]) => (
              <button key={id} onClick={() => { setActorType(id as any); setSelectedActor(null); setActorSearch(''); setActorResults([]); }}
                className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${actorType === id ? 'bg-slate-900 text-white border-slate-900' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>{label}</button>
            ))}
          </div>
          {actorType && (
            <div className="relative max-w-sm">
              {selectedActor ? (
                <div className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg bg-slate-50">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{selectedActor.label}</p>
                    <p className="text-xs text-gray-500">{selectedActor.sub}</p>
                  </div>
                  <button onClick={() => { setSelectedActor(null); setActorSearch(''); }} className="text-gray-400 hover:text-gray-700"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={actorSearch}
                      onChange={e => setActorSearch(e.target.value)}
                      placeholder={actorType === 'student' ? 'Nom, prénom ou matricule…' : 'Nom de l\'enseignant…'}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-slate-400 outline-none"
                    />
                    {actorLoading && <span className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full inline-block" />}
                  </div>
                  {actorResults.length > 0 && (
                    <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {actorResults.map(a => (
                        <button key={a.id + a.type} onClick={() => { setSelectedActor(a); setActorSearch(''); setActorResults([]); }}
                          className="w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
                          <p className="text-sm font-medium">{a.label}</p>
                          <p className="text-xs text-gray-500">{a.sub}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Statut ── */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Statut de présence</p>
          <div className="flex flex-wrap gap-2">
            {([['','Tous'],['present','Présents'],['absent','Absents'],['retard','Retards']] as [string,string][]).map(([id, label]) => (
              <button key={id} onClick={() => setFilterStatut(id)}
                className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${filterStatut === id ? 'bg-slate-900 text-white border-slate-900' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>{label}</button>
            ))}
          </div>
        </div>

        {/* ── Seuil (pour at-risk) ── */}
        {(mode === 'at-risk' || mode === 'export') && (
          <div className="flex items-center gap-4 max-w-sm">
            <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Seuil alerte absences</label>
            <input type="range" min={10} max={80} step={5} value={threshold} onChange={e => setThreshold(parseInt(e.target.value))} className="flex-1" />
            <span className="text-sm font-bold text-red-600 min-w-[38px] text-right">{threshold}%</span>
          </div>
        )}
      </div>

      {/* Sélecteur de mode */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="flex overflow-x-auto border-b border-gray-200">
          {MODE_TABS.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => { setMode(tab.id); setReportData(null); }}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${mode === tab.id ? 'border-slate-900 text-slate-900 bg-slate-50' : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
              >
                <Icon className="w-4 h-4" />{tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {/* Mode Export */}
          {mode === 'export' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {EXPORT_TYPES.map(t => {
                  const Icon = t.icon;
                  return (
                    <div key={t.id} onClick={() => setExportType(t.id)}
                      className={`cursor-pointer p-4 rounded-xl border-2 transition-all ${exportType === t.id ? 'border-slate-900 bg-slate-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <Icon className="w-6 h-6 mb-2 text-slate-700" />
                      <p className="text-sm font-semibold text-gray-900">{t.label}</p>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-4">
                <p className="text-sm font-medium text-gray-700">Format :</p>
                {['pdf','excel','csv'].map(f => (
                  <label key={f} className="flex items-center gap-1 cursor-pointer text-sm">
                    <input type="radio" name="exportFmt" value={f} checked={exportFmt === f} onChange={() => setExportFmt(f)} />
                    {f.toUpperCase()}
                  </label>
                ))}
              </div>
              <button onClick={handleExport} disabled={generating}
                className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 shadow-lg shadow-slate-900/20">
                <Download className="w-5 h-5" />
                {generating ? 'Génération…' : 'Télécharger le rapport'}
              </button>
            </div>
          )}

          {/* Modes avec affichage en page */}
          {mode !== 'export' && (
            <div className="space-y-4">
              <button onClick={handleDisplay} disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 shadow-lg shadow-slate-900/20">
                {loading
                  ? <><span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full inline-block" /> Chargement…</>
                  : <><Eye className="w-5 h-5" />Afficher</>
                }
              </button>

              {reportData && (
                <div className="mt-4">
                  {mode === 'grid'           && renderGrid()}
                  {mode === 'student-detail' && renderStudentDetail()}
                  {mode === 'at-risk'        && renderAtRisk()}
                  {mode === 'teacher-hours'  && renderTeacherHours()}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Erreur globale */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
          <p className="text-red-700 text-sm">{error}</p>
          <button onClick={() => setError('')} className="ml-4 text-red-400 hover:text-red-600 text-lg font-bold">×</button>
        </div>
      )}
    </div>
  );
}
