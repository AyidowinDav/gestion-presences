import { useState } from 'react';
import { Search, Plus, Edit, Trash2, Filter, Calendar, Eye, AlertCircle } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddSessionForm from '../components/forms/AddSessionForm';
import SessionDetailView from '../components/SessionDetailView';
import EditSessionForm from '../components/forms/EditSessionForm';
import { useAppData } from '../context/AppDataContext';

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];

export default function SessionsPage() {
  const { data, loading, error: contextError, refreshSessions } = useAppData();
  const sessions = data.sessions;
  const courses = data.courses;
  const rooms = data.rooms;
  const filieres = data.filieres;
  const options = data.options;
  const [localError, setLocalError] = useState('');
  const error = localError || contextError;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);

  const loadData = () => { setLocalError(''); refreshSessions(); };

  // Options dépendantes de la filière sélectionnée
  const filteredOptionsForSelect = options.filter(o =>
    !selectedFiliere ||
    o.filiere_id === parseInt(selectedFiliere) ||
    o.filiere?.id === parseInt(selectedFiliere)
  );

  const handleFiliereChange = (val: string) => {
    setSelectedFiliere(val);
    setSelectedOption('');
  };

  const filteredSessions = sessions.filter(session => {
    if (!session.cours) return false;
    const matchesSearch = (session.cours.intitule ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (session.cours.code ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (session.salle?.nom ?? '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesNiveau = !selectedNiveau || session.cours.niveau === selectedNiveau;
    const matchesFiliere = !selectedFiliere || session.cours.filiere?.id === parseInt(selectedFiliere);
    const matchesOption = !selectedOption || session.cours.options?.id === parseInt(selectedOption);
    return matchesSearch && matchesNiveau && matchesFiliere && matchesOption;
  });

  const hasActiveFilters = !!selectedNiveau || !!selectedFiliere || !!selectedOption;

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette séance ?')) {
      try {
        await apiService.deleteSeance(id);
        await refreshSessions();
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddSessionSubmit = async (data: any) => {
    try {
      await apiService.createSeance(data);
      await refreshSessions();
      setShowAddModal(false);
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de l\'ajout de la séance');
    }
  };

  const handleEditSessionSubmit = async (data: any) => {
    try {
      await apiService.updateSeance(editingSessionId!, data);
      setEditingSessionId(null);
      setLocalError('');
      await refreshSessions();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la mise à jour de la séance');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-slate-500 mr-2 flex-shrink-0" />
            <p className="text-slate-700 text-sm">{error}</p>
          </div>
          <button onClick={loadData} className="ml-4 px-3 py-1 bg-slate-900 text-white text-sm rounded hover:bg-slate-800">
            Réessayer
          </button>
        </div>
      )}
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Séances</h1>
          <p className="text-gray-600 mt-1">Planifiez et gérez les séances de cours</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ajouter une séance
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Total Séances</p>
          <p className="text-2xl font-bold text-gray-900">{sessions.length}</p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Aujourd'hui</p>
          <p className="text-2xl font-bold text-gray-900">
            {sessions.filter(s => s.date === new Date().toISOString().split('T')[0]).length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Cette semaine</p>
          <p className="text-2xl font-bold text-gray-900">
            {sessions.filter(s => {
              const sessionDate = new Date(s.date);
              const today = new Date();
              const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
              const weekEnd = new Date(today.setDate(today.getDate() - today.getDay() + 6));
              return sessionDate >= weekStart && sessionDate <= weekEnd;
            }).length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Salles utilisées</p>
          <p className="text-2xl font-bold text-gray-900">
            {new Set(sessions.filter(s => s.salle).map(s => s.salle!.id)).size}
          </p>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Rechercher une séance..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <Filter className="w-5 h-5 mr-2" />
          Filtres
        </button>
      </div>

      {/* Filtres */}
      {showFilters && (
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Filière</label>
              <select
                value={selectedFiliere}
                onChange={(e) => handleFiliereChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Toutes les filières</option>
                {filieres.map(f => (
                  <option key={f.id} value={f.id}>{f.nom}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Option</label>
              <select
                value={selectedOption}
                onChange={(e) => setSelectedOption(e.target.value)}
                disabled={!selectedFiliere}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 disabled:bg-gray-100 disabled:text-gray-400"
              >
                <option value="">Toutes les options</option>
                {filteredOptionsForSelect.map(o => (
                  <option key={o.id} value={o.id}>{o.nom}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Niveau</label>
              <select
                value={selectedNiveau}
                onChange={(e) => setSelectedNiveau(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Tous les niveaux</option>
                {niveaux.map(niveau => (
                  <option key={niveau} value={niveau}>{niveau}</option>
                ))}
              </select>
            </div>
          </div>
          {hasActiveFilters && (
            <button
              onClick={() => { setSelectedFiliere(''); setSelectedOption(''); setSelectedNiveau(''); }}
              className="mt-3 text-sm text-slate-600 hover:underline"
            >
              Effacer les filtres
            </button>
          )}
        </div>
      )}

      {/* Tableau des séances */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Filière / Option
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Salle
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Heures
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredSessions.map((session) => (
                <tr key={session.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <div className="font-medium">{session.cours.intitule}</div>
                      <div className="text-gray-500 text-xs">{session.cours.code} - {session.cours.niveau}</div>
                      {session.cours.enseignant && (
                        <div className="text-gray-500 text-xs">
                          {session.cours.enseignant.prenom} {session.cours.enseignant.nom}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {(session.coursParticipants?.length ?? 0) > 1 ? (
                      <div>
                        <div className="font-medium flex items-center gap-1">
                          <span className="px-1.5 py-0.5 text-xs bg-slate-800 text-white rounded">Mutualisée</span>
                          {session.coursParticipants!.length} options
                        </div>
                        <div className="text-gray-500 text-xs truncate max-w-[200px]">
                          {session.coursParticipants!.map(c => c.options?.nom ?? c.filiere?.nom ?? c.code).join(', ')}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="font-medium">{session.cours.filiere?.nom ?? '—'}</div>
                        <div className="text-gray-500 text-xs">{session.cours.options?.nom ?? 'Toutes options'}</div>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <div className="font-medium">{session.salle?.nom ?? '—'}</div>
                      <div className="text-gray-500 text-xs">Capacité: {session.salle?.capacite ?? '—'}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(session.date).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {session.heureDebut} - {session.heureFin}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 py-1 text-xs bg-gray-100 text-slate-800 rounded">
                      {session.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setSelectedSessionId(session.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingSessionId(session.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(session.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && filteredSessions.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune séance trouvée</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || selectedNiveau
                ? 'Essayez de modifier vos filtres'
                : 'Commencez par ajouter des séances'}
            </p>
          </div>
        )}
      </div>

      {/* Add Session Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter une séance"
      >
        <AddSessionForm
          onSubmit={handleAddSessionSubmit}
          onCancel={() => setShowAddModal(false)}
          courses={courses}
          rooms={rooms}
          options={options}
          filieres={filieres}
        />
      </Modal>

      {/* Session Detail View */}
      {selectedSessionId && (
        <SessionDetailView
          sessionId={selectedSessionId}
          onClose={() => setSelectedSessionId(null)}
        />
      )}

      {/* Edit Session Modal */}
      {editingSessionId && (
        <Modal
          isOpen={true}
          onClose={() => setEditingSessionId(null)}
          title="Modifier une séance"
        >
          <EditSessionForm
            sessionId={editingSessionId}
            initialSession={sessions.find(s => s.id === editingSessionId)}
            courses={courses}
            rooms={rooms}
            options={options}
            onSubmit={handleEditSessionSubmit}
            onCancel={() => setEditingSessionId(null)}
          />
        </Modal>
      )}
    </div>
  );
}





