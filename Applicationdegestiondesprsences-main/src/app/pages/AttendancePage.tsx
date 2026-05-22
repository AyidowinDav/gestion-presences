import { useState } from 'react';
import { Search, Filter, Download, Eye } from 'lucide-react';
import PresenceDetailView from '../components/PresenceDetailView';
import apiService from '../services/api';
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
    profHeureEntree?: string | null;
    profHeureSortie?: string | null;
    statut?: string;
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
const statuts = ['Présent', 'Absent', 'Retard', 'Sortie anticipée', 'Annulée'];

export default function AttendancePage() {
  const { data } = useAppData();
  const filieres  = data.filieres;
  const courses   = data.courses;

  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [selectedCours, setSelectedCours] = useState('');
  const [selectedStatut, setSelectedStatut] = useState('');
  const [showTable, setShowTable] = useState(false);
  const [attendance, setAttendance] = useState<Presence[]>([]);
  const [loadingPresences, setLoadingPresences] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPresenceId, setSelectedPresenceId] = useState<number | null>(null);

  const handleFilter = async () => {
    if (selectedFiliere && selectedNiveau && selectedCours) {
      try {
        setLoadingPresences(true);
        setError('');
        const attendanceData = await apiService.getPresences({
          cours_id: parseInt(selectedCours),
          filiere_id: parseInt(selectedFiliere),
          niveau: selectedNiveau
        });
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
    'Présent': 'present',
    'Absent': 'absent',
    'Retard': 'retard',
    'Annulée': 'annulee',
  };

  const filteredAttendance = attendance.filter((record) => {
    const matchesSearch =
      (record.etudiant?.nom || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (record.etudiant?.prenom || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (record.etudiant?.matricule || '').toLowerCase().includes(searchTerm.toLowerCase());
    let matchesStatut = true;
    if (selectedStatut) {
      if (selectedStatut === 'Sortie anticipée') matchesStatut = record.sortieAnticipee;
      else if (selectedStatut === 'Annulée') matchesStatut = record.seance?.statut === 'annulee';
      else matchesStatut = record.statut === (statutMap[selectedStatut] ?? selectedStatut);
    }
    return matchesSearch && matchesStatut;
  });

  const availableOptions = data.options.filter(opt => {
    if (!selectedFiliere) return true;
    const filiere = data.filieres.find(f => f.id === parseInt(selectedFiliere));
    return filiere && (filiere.option_id === opt.id || (filiere as any).option?.id === opt.id);
  });

  const calculateDuration = (start: string | null | undefined, end: string | null | undefined) => {
    if (!start || !end) return null;
    try {
      const [h1, m1] = start.slice(0, 5).split(':').map(Number);
      const [h2, m2] = end.slice(0, 5).split(':').map(Number);
      const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
      if (diff <= 0) return "0 min";
      const hours = Math.floor(diff / 60);
      const mins = diff % 60;
      return hours > 0 ? `${hours}h${mins > 0 ? mins : ''}` : `${mins}min`;
    } catch { return null; }
  };

  const getStatutColor = (statut: string, sortieAnticipee: boolean, sessionStatut?: string) => {
    if (sessionStatut === 'annulee') return 'bg-slate-100 text-slate-600 border border-slate-200';
    if (sortieAnticipee) return 'bg-orange-100 text-orange-800';
    switch (statut) {
      case 'present':  return 'bg-green-100 text-green-800';
      case 'retard':   return 'bg-yellow-100 text-yellow-800';
      case 'absent':   return 'bg-red-100 text-red-800';
      default:         return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatutLabel = (statut: string, sortieAnticipee: boolean, sessionStatut?: string) => {
    if (sessionStatut === 'annulee') return 'Annulée (Prof. Absent)';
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
                const filiereId = e.target.value;
                setSelectedFiliere(filiereId);
                // Trouver la filière et sélectionner son option correspondante automatiquement
                const filiere = data.filieres.find(f => f.id === parseInt(filiereId));
                const optId = filiere?.option_id || (filiere as any)?.option?.id;
                if (optId) {
                  setSelectedOption(optId.toString());
                } else {
                  setSelectedOption('');
                }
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
            >
              <option value="">Sélectionner un cours</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.intitule}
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
            <span className="flex items-center justify-center gap-2 pointer-events-none">
              {loadingPresences && <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />}
              {!loadingPresences && <Filter className="w-4 h-4" />}
              <span>{loadingPresences ? 'Chargement…' : 'Afficher les présences'}</span>
            </span>
          </button>
        </div>
      </div>

      {/* Table des présences */}
      <div className="attendance-view-container">
        {showTable ? (
          <div key="results-view" className="bg-white rounded-xl shadow-sm border border-gray-200">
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
              <button className="flex items-center px-4 py-2 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20">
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
                {filteredAttendance.map((record, index) => (
                  <tr key={`presence-${record.id}-${index}`} className="hover:bg-gray-50 transition-colors">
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
                      {record.seance?.cours?.enseignant ? (
                        <div className="space-y-1">
                          <div className="font-medium truncate max-w-[150px]">
                            {record.seance.cours.enseignant.prenom} {record.seance.cours.enseignant.nom}
                          </div>
                          {record.seance.profHeureEntree ? (
                            <div className="inline-flex flex-col text-[10px] leading-tight text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                              <span>Pointage : {record.seance.profHeureEntree.slice(0, 5)} {record.seance.profHeureSortie ? `→ ${record.seance.profHeureSortie.slice(0, 5)}` : ''}</span>
                              {record.seance.profHeureSortie && (
                                <span className="font-bold">Durée réelle : {calculateDuration(record.seance.profHeureEntree, record.seance.profHeureSortie)}</span>
                              )}
                            </div>
                          ) : (
                            <div className="text-[10px] text-red-500 font-medium italic">Non pointé (Prof)</div>
                          )}
                        </div>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span>{record.seance?.date ? new Date(record.seance.date).toLocaleDateString('fr-FR') : '—'}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span>{record.heureEntree ? (record.heureEntree.includes('T') ? record.heureEntree.slice(11, 16) : record.heureEntree.slice(0, 5)) : '—'}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span>{record.heureSortie ? (record.heureSortie.includes('T') ? record.heureSortie.slice(11, 16) : record.heureSortie.slice(0, 5)) : '—'}</span>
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
                          record.statut, record.sortieAnticipee, record.seance?.statut
                        )}`}
                      >
                        {getStatutLabel(record.statut, record.sortieAnticipee, record.seance?.statut)}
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
        ) : (
          <div key="placeholder-view" className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-center">
            <Filter className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Sélectionnez les filtres pour afficher les présences
            </h3>
            <p className="text-gray-600">
              Veuillez sélectionner une filière, un niveau et un cours pour voir les présences
            </p>
          </div>
        )}
      </div>

      {/* Presence Detail View */}
      {selectedPresenceId && (
        <PresenceDetailView
          presenceId={selectedPresenceId}
          onClose={() => setSelectedPresenceId(null)}
        />
      )}
    </div>
  );
}
