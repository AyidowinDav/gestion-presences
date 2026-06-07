import { useState, useEffect } from 'react';
import { Search, Filter, Download, Eye } from 'lucide-react';
import PresenceDetailView from '../components/PresenceDetailView';
import apiService, { Seance } from '../services/api';
import { useAppData } from '../context/AppDataContext';

interface Presence {
  id: number;
  heureEntree: string;
  heureSortie: string | null;
  modeEntree: string;
  modeSortie: string | null;
  statut: string;
  sortieAnticipee: boolean;
  etudiant: {
    id: number;
    nom: string;
    prenom: string;
    matricule: string;
    niveau: string;
  };
  seance: {
    id: number;
    date: string;
    heureDebut: string;
    heureFin: string;
    cours: {
      id: number;
      intitule: string;
      code: string;
      enseignant?: { id: number; nom: string; prenom: string; grade: string } | null;
    };
    salle?: { id: number; nom: string } | null;
  };
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
const statuts = ['Présent', 'Absent', 'Retard', 'Sortie anticipée'];

function formatSeanceLabel(s: Seance): string {
  const date = s.date ? new Date(s.date).toLocaleDateString('fr-FR') : '—';
  const debut = s.heureDebut ? s.heureDebut.slice(11, 16) || s.heureDebut.slice(0, 5) : '';
  const fin = s.heureFin ? s.heureFin.slice(11, 16) || s.heureFin.slice(0, 5) : '';
  return `${date} · ${debut}–${fin}`;
}

export default function AttendancePage() {
  const { data } = useAppData();
  const filieres  = data.filieres;
  const courses   = data.courses;

  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [selectedCours, setSelectedCours] = useState('');
  const [selectedSeance, setSelectedSeance] = useState('');
  const [seances, setSeances] = useState<Seance[]>([]);
  const [loadingSeances, setLoadingSeances] = useState(false);
  const [selectedStatut, setSelectedStatut] = useState('');
  const [showTable, setShowTable] = useState(false);
  const [attendance, setAttendance] = useState<Presence[]>([]);
  const [loadingPresences, setLoadingPresences] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPresenceId, setSelectedPresenceId] = useState<number | null>(null);

  // Charger les séances quand le cours change
  useEffect(() => {
    if (!selectedCours) {
      setSeances([]);
      setSelectedSeance('');
      return;
    }
    setLoadingSeances(true);
    setSelectedSeance('');
    apiService.getSeances({ cours_id: parseInt(selectedCours) })
      .then(setSeances)
      .catch(() => setSeances([]))
      .finally(() => setLoadingSeances(false));
  }, [selectedCours]);

  const handleFilter = async () => {
    if (selectedFiliere && selectedNiveau && selectedCours) {
      try {
        setLoadingPresences(true);
        setError('');
        const params: Parameters<typeof apiService.getPresences>[0] = {
          cours_id: parseInt(selectedCours),
          filiere_id: parseInt(selectedFiliere),
          niveau: selectedNiveau,
        };
        if (selectedSeance) params.seance_id = parseInt(selectedSeance);
        const attendanceData = await apiService.getPresences(params);
        setAttendance(attendanceData as any);
        setShowTable(true);
      } catch (err: any) {
        setError(err.message || 'Erreur lors du chargement des données de présence');
      } finally {
        setLoadingPresences(false);
      }
    }
  };

  const statutMap: Record<string, string> = {
    'Présent': 'present', 'Absent': 'absent', 'Retard': 'retard', 'Sortie anticipée': 'sortie',
  };

  const filteredAttendance = attendance.filter((record) => {
    if (!record.etudiant) return false;
    const matchesSearch =
      record.etudiant.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.etudiant.prenom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.etudiant.matricule.toLowerCase().includes(searchTerm.toLowerCase());
    let matchesStatut = true;
    if (selectedStatut) {
      if (selectedStatut === 'Sortie anticipée') matchesStatut = record.sortieAnticipee;
      else matchesStatut = record.statut === (statutMap[selectedStatut] ?? selectedStatut);
    }
    return matchesSearch && matchesStatut;
  });

  const selectedFiliereObj = filieres.find(f => f.id === parseInt(selectedFiliere));
  const availableOptions = selectedFiliereObj?.options ?? [];

  // Seuls les cours correspondant à la filière + option + niveau choisis s'affichent.
  const filteredCourses = courses.filter((c: any) => {
    const fOk = !selectedFiliere || (c.filieres || []).some((f: any) => f.id === parseInt(selectedFiliere));
    const oOk = !selectedOption  || (c.options  || []).some((o: any) => o.id === parseInt(selectedOption));
    const nOk = !selectedNiveau  || c.niveau === selectedNiveau;
    return fOk && oOk && nOk;
  });

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case 'present':  return 'bg-gray-100 text-slate-800';
      case 'retard':   return 'bg-slate-100 text-slate-800';
      case 'absent':   return 'bg-gray-100 text-slate-800';
      default:         return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatutLabel = (statut: string, sortieAnticipee: boolean) => {
    if (sortieAnticipee) return 'Sortie anticipée';
    switch (statut) {
      case 'present': return 'Présent';
      case 'retard':  return 'En retard';
      case 'absent':  return 'Absent';
      default:        return statut;
    }
  };

  const handleViewPresence = (id: number) => {
    setSelectedPresenceId(id);
  };

  // Récupère HH:mm depuis une date "YYYY-MM-DD HH:MM:SS", ISO, ou null
  const heureCourte = (dt: string | null | undefined) => {
    if (!dt) return '';
    const m = String(dt).match(/(\d{2}):(\d{2})/);
    return m ? `${m[1]}:${m[2]}` : '';
  };

  // Export CSV (ouvrable dans Excel) des présences actuellement affichées
  const handleExport = () => {
    if (filteredAttendance.length === 0) return;

    const headers = [
      'Matricule', 'Nom', 'Prénom', 'Niveau', 'Cours', 'Code',
      'Date', 'Début', 'Fin', 'Salle', 'Enseignant',
      'Statut', 'Heure entrée', 'Heure sortie', 'Mode entrée', 'Sortie anticipée',
    ];

    // Échappement CSV : on entoure de guillemets si le champ contient ; " ou un retour à la ligne
    const esc = (v: any) => {
      const s = String(v ?? '');
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const lignes = filteredAttendance.map((r) => [
      r.etudiant?.matricule,
      r.etudiant?.nom,
      r.etudiant?.prenom,
      r.etudiant?.niveau,
      r.seance?.cours?.intitule,
      r.seance?.cours?.code,
      r.seance?.date ? new Date(r.seance.date).toLocaleDateString('fr-FR') : '',
      heureCourte(r.seance?.heureDebut),
      heureCourte(r.seance?.heureFin),
      r.seance?.salle?.nom ?? '',
      r.seance?.cours?.enseignant
        ? `${r.seance.cours.enseignant.prenom} ${r.seance.cours.enseignant.nom}`
        : '',
      getStatutLabel(r.statut, false),
      heureCourte(r.heureEntree),
      heureCourte(r.heureSortie),
      r.modeEntree ?? '',
      r.sortieAnticipee ? 'Oui' : 'Non',
    ].map(esc).join(';'));

    // ﻿ = BOM UTF-8 pour qu'Excel affiche correctement les accents
    const csv = '﻿' + [headers.join(';'), ...lignes].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const nomCours = (courses.find((c: any) => c.id === parseInt(selectedCours))?.intitule || 'presences')
      .replace(/[^a-z0-9]+/gi, '_');
    const a = document.createElement('a');
    a.href = url;
    a.download = `presences_${nomCours}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Présences</h1>
          <p className="text-gray-600 mt-1">Consultez et gérez les présences des étudiants</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-slate-700" />
          <h2 className="text-lg font-semibold text-gray-900">Filtres de recherche</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filière <span className="text-slate-500">*</span>
            </label>
            <select
              value={selectedFiliere}
              onChange={(e) => {
                setSelectedFiliere(e.target.value);
                setSelectedOption('');
                setSelectedCours('');
                setShowTable(false);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
            >
              <option value="">Sélectionner une filière</option>
              {filieres.map((filiere) => (
                <option key={filiere.id} value={filiere.id}>
                  {filiere.nom}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Option</label>
            <select
              value={selectedOption}
              onChange={(e) => {
                setSelectedOption(e.target.value);
                setSelectedCours('');
                setShowTable(false);
              }}
              disabled={!selectedFiliere || availableOptions.length === 0}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">
                {availableOptions.length === 0 ? 'Aucune option' : 'Toutes les options'}
              </option>
              {availableOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.nom}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Niveau <span className="text-slate-500">*</span>
            </label>
            <select
              value={selectedNiveau}
              onChange={(e) => {
                setSelectedNiveau(e.target.value);
                setSelectedCours('');
                setShowTable(false);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
            >
              <option value="">Sélectionner un niveau</option>
              {niveaux.map((niveau) => (
                <option key={niveau} value={niveau}>
                  {niveau}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cours <span className="text-slate-500">*</span>
            </label>
            <select
              value={selectedCours}
              onChange={(e) => {
                setSelectedCours(e.target.value);
                setShowTable(false);
              }}
              disabled={!selectedFiliere || !selectedNiveau || (availableOptions.length > 0 && !selectedOption)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">
                {!selectedFiliere || !selectedNiveau || (availableOptions.length > 0 && !selectedOption)
                  ? 'Choisissez filière, option et niveau'
                  : filteredCourses.length === 0
                  ? 'Aucun cours pour ce choix'
                  : 'Sélectionner un cours'}
              </option>
              {filteredCourses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.intitule}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Séance{' '}
              {loadingSeances && (
                <span className="text-xs text-slate-500">(chargement…)</span>
              )}
            </label>
            <select
              value={selectedSeance}
              onChange={(e) => {
                setSelectedSeance(e.target.value);
                setShowTable(false);
              }}
              disabled={!selectedCours || seances.length === 0}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">
                {!selectedCours
                  ? 'Sélectionner un cours d\'abord'
                  : seances.length === 0
                  ? 'Aucune séance'
                  : 'Toutes les séances'}
              </option>
              {seances.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatSeanceLabel(s)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
            <select
              value={selectedStatut}
              onChange={(e) => setSelectedStatut(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
            >
              <option value="">Tous les statuts</option>
              {statuts.map((statut) => (
                <option key={statut} value={statut}>
                  {statut}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex gap-3">
          <button
            onClick={handleFilter}
            disabled={!selectedFiliere || !selectedNiveau || !selectedCours || loadingPresences}
            className="px-6 py-2 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 transition-all disabled:bg-gray-300 disabled:cursor-not-allowed shadow-lg shadow-slate-900/20 disabled:shadow-none"
          >
            {loadingPresences
              ? <span className="inline-flex items-center gap-2"><span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full inline-block" /> Chargement…</span>
              : <><Filter className="w-4 h-4 inline mr-2" />Afficher les présences</>
            }
          </button>
        </div>
      </div>

      {/* Table des présences */}
      {showTable && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Rechercher un étudiant..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
                />
              </div>
              <button
                onClick={handleExport}
                disabled={filteredAttendance.length === 0}
                className="flex items-center px-4 py-2 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-5 h-5 mr-2" />
                Exporter (Excel)
              </button>
            </div>
          </div>
          {/* Statistiques */}
          {filteredAttendance.length > 0 && (
            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Total</p>
                  <p className="text-2xl font-bold text-gray-900">{filteredAttendance.length}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Présents</p>
                  <p className="text-2xl font-bold text-slate-700">
                    {filteredAttendance.filter((r) => r.statut === 'present').length}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Retards</p>
                  <p className="text-2xl font-bold text-slate-600">
                    {filteredAttendance.filter((r) => r.statut === 'retard').length}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Sorties anticipées</p>
                  <p className="text-2xl font-bold text-slate-700">
                    {filteredAttendance.filter((r) => r.sortieAnticipee).length}
                  </p>
                </div>
              </div>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Étudiant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cours
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Enseignant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Heure Entrée
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Heure Sortie
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mode
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAttendance.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {record.etudiant?.nom} {record.etudiant?.prenom}
                        </div>
                        <div className="text-xs text-gray-500">{record.etudiant?.matricule}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="font-medium">{record.seance?.cours?.intitule}</div>
                      <div className="text-xs text-gray-500">{record.seance?.cours?.code}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {record.seance?.cours?.enseignant
                        ? <div>
                            <div className="font-medium">{record.seance.cours.enseignant.prenom} {record.seance.cours.enseignant.nom}</div>
                            <div className="text-xs text-gray-500">{record.seance.cours.enseignant.grade}</div>
                          </div>
                        : <span className="text-gray-400">—</span>
                      }
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.seance?.date ? new Date(record.seance.date).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.heureEntree ? record.heureEntree.slice(11, 16) || record.heureEntree.slice(0, 5) : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.heureSortie ? record.heureSortie.slice(11, 16) || record.heureSortie.slice(0, 5) : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-xs">
                        <div className="text-gray-600">
                          Entrée: <span className="font-medium">{record.modeEntree}</span>
                        </div>
                        {record.modeSortie && (
                          <div className="text-gray-600">
                            Sortie: <span className="font-medium">{record.modeSortie}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatutColor(
                          record.statut
                        )}`}
                      >
                        {getStatutLabel(record.statut, record.sortieAnticipee)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleViewPresence(record.id)}
                        className="text-slate-700 hover:text-slate-900 transition-colors"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredAttendance.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">Aucune présence trouvée</p>
            </div>
          )}
        </div>
      )}

      {!showTable && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center">
          <Filter className="w-12 h-12 text-slate-700 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Sélectionnez les filtres pour afficher les présences
          </h3>
          <p className="text-gray-600">
            Veuillez sélectionner une filière, un niveau et un cours pour voir les présences
          </p>
        </div>
      )}

      {/* Presence Detail View */}
      {selectedPresenceId && (
        <PresenceDetailView
          presenceId={selectedPresenceId}
          onClose={() => setSelectedPresenceId(null)}
        />
      )}

      {error && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
          <p className="text-slate-700 text-sm">{error}</p>
          <button onClick={() => setError('')} className="ml-4 text-slate-500 hover:text-slate-700 text-lg font-bold">×</button>
        </div>
      )}
    </div>
  );
}
