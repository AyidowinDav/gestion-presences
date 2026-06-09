import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, DoorOpen, Eye, AlertCircle } from 'lucide-react';
import apiService, { Centre } from '../services/api';
import Modal from '../components/Modal';
import AddRoomForm from '../components/forms/AddRoomForm';
import RoomDetailView from '../components/RoomDetailView';
import EditRoomForm from '../components/forms/EditRoomForm';
import { useAppData } from '../context/AppDataContext';

export default function RoomsPage() {
  const { data, loading, error: contextError, refreshRooms } = useAppData();
  const rooms = data.rooms;
  const [localError, setLocalError] = useState('');
  const error = localError || contextError;
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [editingRoomId, setEditingRoomId] = useState<number | null>(null);
  const [centres, setCentres] = useState<Centre[]>([]);

  useEffect(() => {
    apiService.getCentres().then(setCentres).catch(() => setCentres([]));
  }, []);

  const loadData = () => { setLocalError(''); refreshRooms(); };

  const filteredRooms = rooms.filter(room =>
    room.nom.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCapacity = rooms.reduce((sum, room) => sum + room.capacite, 0);
  const averageCapacity = rooms.length > 0 ? Math.round(totalCapacity / rooms.length) : 0;

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette salle ?')) {
      try {
        await apiService.deleteSalle(id);
        await refreshRooms();
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddRoomSubmit = async (data: any) => {
    try {
      await apiService.createSalle(data);
      await refreshRooms();
      setShowAddModal(false);
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de l\'ajout de la salle');
    }
  };

  const handleEditRoomSubmit = async (data: any) => {
    try {
      await apiService.updateSalle(editingRoomId!, data);
      setEditingRoomId(null);
      setLocalError('');
      await refreshRooms();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la mise à jour de la salle');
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
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Salles</h1>
          <p className="text-gray-600 mt-1">Gérez les salles de cours et leurs capacités</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ajouter une salle
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Total Salles</p>
          <p className="text-3xl font-bold text-gray-900">{rooms.length}</p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Capacité Totale</p>
          <p className="text-3xl font-bold text-gray-900">{totalCapacity}</p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <p className="text-sm font-medium text-gray-600 mb-1">Capacité Moyenne</p>
          <p className="text-3xl font-bold text-gray-900">{averageCapacity}</p>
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
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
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
                  Centre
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
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-slate-800">
                      {room.capacite} places
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {(room as any).centre?.nom ?? '—'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setSelectedRoomId(room.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingRoomId(room.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(room.id)}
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

        {!loading && filteredRooms.length === 0 && (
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
          existingRooms={rooms}
          centres={centres}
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
            initialRoom={rooms.find(r => r.id === editingRoomId)}
            existingRooms={rooms}
            onSubmit={handleEditRoomSubmit}
            onCancel={() => setEditingRoomId(null)}
          />
        </Modal>
      )}
    </div>
  );
}





