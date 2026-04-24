import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Filter, Calendar, Eye, AlertCircle } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddSessionForm from '../components/forms/AddSessionForm';
import SessionDetailView from '../components/SessionDetailView';
import EditSessionForm from '../components/forms/EditSessionForm';

interface Seance {
  id: number;
  cours: {
    id: number;
    code: string;
    intitule: string;
    niveau: string;
    enseignant?: {
      nom: string;
      prenom: string;
    };
  };
  salle: {
    id: number;
    nom: string;
    capacite: number;
  };
  date: string;
  heure_debut: string;
  heure_fin: string;
  type: string;
  description?: string;
}

interface Cours {
  id: number;
  code: string;
  intitule: string;
  niveau: string;
  enseignant?: {
    id: number;
    nom: string;
    prenom: string;
    grade: string;
  };
}

interface Salle {
  id: number;
  nom: string;
  capacite: number;
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Seance[]>([]);
  const [courses, setCourses] = useState<Cours[]>([]);
  const [rooms, setRooms] = useState<Salle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      // Charger toutes les données en parallèle pour un chargement optimal
      const [sessionsData, coursesData, roomsData] = await Promise.all([
        apiService.getSeances(),
        apiService.getCours(),
        apiService.getSalles()
      ]);

      setSessions(sessionsData);
      setCourses(coursesData);
      setRooms(roomsData);

      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const filteredSessions = sessions.filter(session => {
    const matchesSearch = session.cours.intitule.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.cours.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.salle.nom.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesNiveau = !selectedNiveau || session.cours.niveau === selectedNiveau;

    return matchesSearch && matchesNiveau;
  });

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette séance ?')) {
      try {
        await apiService.deleteSeance(id);
        setSessions(sessions.filter(session => session.id !== id));
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddSession = () => {
    setShowAddModal(true);
  };

  const handleAddSessionSubmit = async (data: any) => {
    try {
      await apiService.createSeance(data);
      await loadData(); // Recharger les données
      setShowAddModal(false);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'ajout de la séance');
    }
  };

  const handleEditSession = (id: number) => {
    setEditingSessionId(id);
  };

  const handleViewSession = (id: number) => {
    setSelectedSessionId(id);
  };

  const handleEditSessionSubmit = async (data: any) => {
    try {
      await apiService.updateSeance(editingSessionId!, data);
      setEditingSessionId(null);
      await loadData(); // Recharger la liste
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la mise à jour de la séance');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center bg-white rounded-xl shadow-lg p-8 max-w-sm mx-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-6"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Chargement en cours</h3>
          <p className="text-gray-600 text-sm mb-4">Récupération des données des séances...</p>
          <div className="flex items-center justify-center space-x-2">
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce"></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center bg-red-50 p-6 rounded-lg border border-red-200">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-700">{error}</p>
          <button
            onClick={loadData}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Séances</h1>
          <p className="text-gray-600 mt-1">Planifiez et gérez les séances de cours</p>
        </div>
        <button
          onClick={handleAddSession}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ajouter une séance
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <p className="text-sm font-medium text-blue-600 mb-1">Total Séances</p>
          <p className="text-2xl font-bold text-blue-900">{sessions.length}</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <p className="text-sm font-medium text-green-600 mb-1">Aujourd'hui</p>
          <p className="text-2xl font-bold text-green-900">
            {sessions.filter(s => s.date === new Date().toISOString().split('T')[0]).length}
          </p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
          <p className="text-sm font-medium text-purple-600 mb-1">Cette semaine</p>
          <p className="text-2xl font-bold text-purple-900">
            {sessions.filter(s => {
              const sessionDate = new Date(s.date);
              const today = new Date();
              const weekStart = new Date(today.setDate(today.getDate() - today.getDay()));
              const weekEnd = new Date(today.setDate(today.getDate() - today.getDay() + 6));
              return sessionDate >= weekStart && sessionDate <= weekEnd;
            }).length}
          </p>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 border border-orange-200">
          <p className="text-sm font-medium text-orange-600 mb-1">Salles utilisées</p>
          <p className="text-2xl font-bold text-orange-900">
            {new Set(sessions.map(s => s.salle.id)).size}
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
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Niveau</label>
              <select
                value={selectedNiveau}
                onChange={(e) => setSelectedNiveau(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Tous les niveaux</option>
                {niveaux.map(niveau => (
                  <option key={niveau} value={niveau}>{niveau}</option>
                ))}
              </select>
            </div>
          </div>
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
              {filteredSessions.map((session: Seance) => (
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
                    <div>
                      <div className="font-medium">{session.salle.nom}</div>
                      <div className="text-gray-500 text-xs">Capacité: {session.salle.capacite}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(session.date).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {session.heure_debut} - {session.heure_fin}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                      {session.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleViewSession(session.id)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEditSession(session.id)}
                        className="text-yellow-600 hover:text-yellow-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(session.id)}
                        className="text-red-600 hover:text-red-900"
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

        {filteredSessions.length === 0 && (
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
            courses={courses}
            rooms={rooms}
            onSubmit={handleEditSessionSubmit}
            onCancel={() => setEditingSessionId(null)}
          />
        </Modal>
      )}
    </div>
  );
}
