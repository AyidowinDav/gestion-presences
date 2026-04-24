import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, DoorOpen, Eye, AlertCircle } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddRoomForm from '../components/forms/AddRoomForm';
import RoomDetailView from '../components/RoomDetailView';
import EditRoomForm from '../components/forms/EditRoomForm';

interface Salle {
  id: number;
  nom: string;
  capacite: number;
  uidRfid?: string;
  qrCodeData?: string;
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Salle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [editingRoomId, setEditingRoomId] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const roomsData = await apiService.getSalles();
      setRooms(roomsData);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const filteredRooms = rooms.filter(room =>
    room.nom.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCapacity = rooms.reduce((sum, room) => sum + room.capacite, 0);
  const averageCapacity = rooms.length > 0 ? Math.round(totalCapacity / rooms.length) : 0;

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette salle ?')) {
      try {
        await apiService.deleteSalle(id);
        setRooms(rooms.filter(room => room.id !== id));
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddRoom = () => {
    setShowAddModal(true);
  };

  const handleAddRoomSubmit = async (data: any) => {
    try {
      await apiService.createSalle(data);
      await loadData(); // Recharger les données
      setShowAddModal(false);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'ajout de la salle');
    }
  };

  const handleEditRoom = (id: number) => {
    setEditingRoomId(id);
  };

  const handleViewRoom = (id: number) => {
    setSelectedRoomId(id);
  };

  const handleEditRoomSubmit = async (data: any) => {
    try {
      await apiService.updateSalle(editingRoomId!, data);
      setEditingRoomId(null);
      await loadData(); // Recharger la liste
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la mise à jour de la salle');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center bg-white rounded-xl shadow-lg p-8 max-w-sm mx-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-6"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Chargement en cours</h3>
          <p className="text-gray-600 text-sm mb-4">Récupération des données des salles...</p>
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
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Salles</h1>
          <p className="text-gray-600 mt-1">Gérez les salles de cours et leurs capacités</p>
        </div>
        <button
          onClick={handleAddRoom}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ajouter une salle
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <p className="text-sm font-medium text-blue-600 mb-1">Total Salles</p>
          <p className="text-3xl font-bold text-blue-900">{rooms.length}</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <p className="text-sm font-medium text-green-600 mb-1">Capacité Totale</p>
          <p className="text-3xl font-bold text-green-900">{totalCapacity}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
          <p className="text-sm font-medium text-purple-600 mb-1">Capacité Moyenne</p>
          <p className="text-3xl font-bold text-purple-900">{averageCapacity}</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher une salle..."
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Tableau des salles */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nom
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Capacité
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Équipement
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRooms.map((room) => (
                <tr key={room.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <DoorOpen className="w-5 h-5 text-gray-400 mr-3" />
                      <span className="text-sm font-medium text-gray-900">{room.nom}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      {room.capacite} places
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      Salle de cours
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2 py-1 text-xs bg-gray-100 rounded">Projecteur</span>
                      <span className="px-2 py-1 text-xs bg-gray-100 rounded">Tableau blanc</span>
                      <span className="px-2 py-1 text-xs bg-gray-100 rounded">WiFi</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleViewRoom(room.id)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEditRoom(room.id)}
                        className="text-yellow-600 hover:text-yellow-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(room.id)}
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

        {filteredRooms.length === 0 && (
          <div className="text-center py-12">
            <DoorOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune salle trouvée</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm
                ? 'Essayez de modifier votre recherche'
                : 'Commencez par ajouter des salles'}
            </p>
          </div>
        )}
      </div>

      {/* Add Room Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter une salle"
      >
        <AddRoomForm
          onSubmit={handleAddRoomSubmit}
          onCancel={() => setShowAddModal(false)}
        />
      </Modal>

      {/* Room Detail View */}
      {selectedRoomId && (
        <RoomDetailView
          roomId={selectedRoomId}
          onClose={() => setSelectedRoomId(null)}
        />
      )}

      {/* Edit Room Modal */}
      {editingRoomId && (
        <Modal
          isOpen={true}
          onClose={() => setEditingRoomId(null)}
          title="Modifier une salle"
        >
          <EditRoomForm
            roomId={editingRoomId}
            onSubmit={handleEditRoomSubmit}
            onCancel={() => setEditingRoomId(null)}
          />
        </Modal>
      )}
    </div>
  );
}
