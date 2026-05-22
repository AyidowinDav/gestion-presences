import { useState, useEffect } from 'react';
import { FileText, Download, Filter, TrendingUp, Calendar, Users, AlertCircle, Clock } from 'lucide-react';
import apiService from '../services/api';

interface Filiere {
  id: number;
  nom: string;
  code: string;
}

const reportTypes = [
  {
    id: 'attendance-rate',
    name: 'Taux de Présence',
    description: 'Rapport détaillé des taux de présence par filière, niveau et période',
    icon: TrendingUp,
    color: 'blue',
  },
  {
    id: 'student-attendance',
    name: 'Présences par Étudiant',
    description: 'Historique complet des présences pour chaque étudiant',
    icon: Users,
    color: 'green',
  },
  {
    id: 'course-attendance',
    name: 'Présences par Cours',
    description: 'Statistiques de présence pour chaque cours et séance',
    icon: Calendar,
    color: 'purple',
  },
  {
    id: 'monthly-summary',
    name: 'Résumé Mensuel',
    description: 'Synthèse mensuelle des présences et statistiques globales',
    icon: FileText,
    color: 'orange',
  },
  {
    id: 'teacher-hours',
    name: 'Suivi Heures Enseignants',
    description: 'Heure de scan, heure de sortie, durée effective, heures écoulées et restantes par enseignant. Les séances d\'absence sont annulées et exclues du décompte.',
    icon: Clock,
    color: 'blue',
  },
];

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];

interface RecentReport {
  id: string;
  name: string;
  date: string;
  type: string;
  size: string;
  downloadUrl: string;
}

interface ReportStats {
  totalReports: number;
  thisMonth: number;
  averageRate: number;
  preferredFormat: string;
}

export default function ReportsPage() {
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [recentReports, setRecentReports] = useState<RecentReport[]>([]);
  const [reportStats, setReportStats] = useState<ReportStats | null>(null);
  const [selectedReport, setSelectedReport] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('pdf');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
    // Charger les rapports récents depuis localStorage
    const stored = localStorage.getItem('recentReports');
    if (stored) {
      try { setRecentReports(JSON.parse(stored)); } catch {}
    }
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [filieresData, reportStatsData] = await Promise.all([
        apiService.getFilieres(),
        apiService.getReportStats()
      ]);
      setFilieres(filieresData);
      setReportStats(reportStatsData);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const addToRecentReports = (type: string, format: string, filename: string) => {
    const label = reportTypes.find(r => r.id === type)?.name ?? type;
    const newReport: RecentReport = {
      id: Date.now().toString(),
      name: filename,
      date: new Date().toISOString(),
      type: label,
      size: format.toUpperCase(),
      downloadUrl: '',
    };
    setRecentReports(prev => {
      const updated = [newReport, ...prev].slice(0, 10);
      localStorage.setItem('recentReports', JSON.stringify(updated));
      return updated;
    });
  };

  const handleGenerateReport = async () => {
    if (!selectedReport) {
      setError('Veuillez sélectionner un type de rapport');
      return;
    }
    if (!startDate || !endDate) {
      setError('Veuillez renseigner une date de début et une date de fin');
      return;
    }

    try {
      setGenerating(true);
      setError('');

      const response = await apiService.generateReport({
        type: selectedReport,
        startDate,
        endDate,
        filiere: selectedFiliere || undefined,
        niveau: selectedNiveau || undefined,
        format: selectedFormat,
      });

      const link = document.createElement('a');
      link.href = response.downloadUrl;
      link.download = response.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(response.downloadUrl), 5000);
      addToRecentReports(selectedReport, selectedFormat, response.filename);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la génération du rapport');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Rapports et Statistiques</h1>
        <p className="text-gray-600 mt-1">Générez des rapports détaillés sur les présences</p>
      </div>

      {error && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-slate-500 mr-2 flex-shrink-0" />
            <p className="text-slate-700 text-sm">{error}</p>
          </div>
          <button onClick={() => setError('')} className="ml-4 text-slate-500 hover:text-slate-700 text-lg font-bold">×</button>
        </div>
      )}

      {/* Types de rapports */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reportTypes.map((report) => {
          const Icon = report.icon;
          const bgColor = {
            blue: 'bg-gray-50',
            green: 'bg-gray-50',
            purple: 'bg-gray-50',
            orange: 'bg-gray-50',
          }[report.color];
          const iconColor = {
            blue: 'text-slate-700',
            green: 'text-slate-700',
            purple: 'text-slate-700',
            orange: 'text-slate-700',
          }[report.color];
          const borderColor = {
            blue: 'border-gray-200',
            green: 'border-gray-200',
            purple: 'border-gray-200',
            orange: 'border-gray-200',
          }[report.color];

          return (
            <div
              key={report.id}
              onClick={() => setSelectedReport(report.id)}
              className={`bg-white rounded-xl shadow-sm border-2 p-6 cursor-pointer transition-all hover:shadow-lg ${selectedReport === report.id
                ? `${borderColor} bg-gradient-to-br from-${report.color}-50 to-white`
                : 'border-gray-200 hover:border-gray-300'
                }`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-lg ${bgColor}`}>
                  <Icon className={`w-8 h-8 ${iconColor}`} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">{report.name}</h3>
                  <p className="text-sm text-gray-600">{report.description}</p>
                </div>
                {selectedReport === report.id && (
                  <div className="w-6 h-6 bg-slate-900 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Filtres de génération */}
      {selectedReport && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Filter className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-semibold text-gray-900">Paramètres du rapport</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Période */}
            <div className="md:col-span-2">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Période</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de début
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Filière */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filière</label>
              <select
                value={selectedFiliere}
                onChange={(e) => setSelectedFiliere(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
              >
                <option value="">Toutes les filières</option>
                {filieres.map((filiere) => (
                  <option key={filiere.id} value={filiere.id}>
                    {filiere.nom}
                  </option>
                ))}
              </select>
            </div>

            {/* Niveau */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Niveau</label>
              <select
                value={selectedNiveau}
                onChange={(e) => setSelectedNiveau(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
              >
                <option value="">Tous les niveaux</option>
                {niveaux.map((niveau) => (
                  <option key={niveau} value={niveau}>
                    {niveau}
                  </option>
                ))}
              </select>
            </div>

            {/* Format d'export */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Format d'export
              </label>
              <div className="flex gap-4">
                {(['pdf', 'excel', 'csv'] as const).map((fmt) => (
                  <label key={fmt} className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name="format"
                      value={fmt}
                      checked={selectedFormat === fmt}
                      onChange={() => setSelectedFormat(fmt)}
                      className="w-4 h-4 text-slate-700 focus:ring-slate-400 border-gray-300"
                    />
                    <span className="ml-2 text-sm text-gray-700">{fmt.toUpperCase()}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={handleGenerateReport}
              disabled={generating}
              className="flex items-center px-6 py-3 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-5 h-5 mr-2" />
              {generating ? 'Génération en cours...' : 'Générer le rapport'}
            </button>
            <button
              onClick={() => {
                setSelectedReport('');
                setSelectedFiliere('');
                setSelectedNiveau('');
                setStartDate('');
                setEndDate('');
                setSelectedFormat('pdf');
                setError('');
              }}
              className="px-6 py-3 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
            >
              Réinitialiser
            </button>
          </div>
        </div>
      )}

      {/* Rapports récents */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Rapports récents</h2>
        <div className="space-y-3">
          {recentReports.length > 0 ? (
            recentReports.map((report) => (
              <div
                key={report.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-slate-700" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{report.name}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(report.date).toLocaleDateString('fr-FR')} • {report.type} • {report.size}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = report.downloadUrl;
                    link.download = report.name;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="flex items-center px-3 py-1.5 text-sm bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4 mr-1" />
                  Télécharger
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Aucun rapport récent</p>
              <p className="text-sm text-gray-500 mt-1">
                Générez votre premier rapport en utilisant les filtres ci-dessus
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Statistiques globales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Rapports générés</p>
          <p className="text-3xl font-bold text-gray-900">
            {reportStats?.totalReports || 0}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Ce mois-ci</p>
          <p className="text-3xl font-bold text-gray-900">
            {reportStats?.thisMonth || 0}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Taux moyen</p>
          <p className="text-3xl font-bold text-gray-900">
            {reportStats ? `${reportStats.averageRate}%` : '0%'}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Format préféré</p>
          <p className="text-3xl font-bold text-gray-900">
            {reportStats?.preferredFormat || 'PDF'}
          </p>
        </div>
      </div>
    </div>
  );
}





