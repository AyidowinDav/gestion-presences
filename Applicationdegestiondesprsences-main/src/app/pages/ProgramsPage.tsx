import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, GraduationCap, AlertCircle } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddProgramForm from '../components/forms/AddProgramForm';

interface Filiere {
  id: number;
  code: string;
  nom: string;
  description?: string;
  departement?: string;
  niveau?: string;
  duree?: number;
}

interface Option {
  id: number;
  nom: string;
  code: string;
  filiere_id: number;
}

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Filiere[]>([]);
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [programsData, optionsData] = await Promise.all([
        apiService.getFilieres(),
        apiService.getOptions()
      ]);
      setPrograms(programsData);
      setOptions(optionsData);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const filteredPrograms = programs.filter((program: Filiere) =>
    program.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    program.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Fonction pour récupérer les options d'une filière
  const getOptionsByFiliere = (filiereId: number) => {
    const filiereOptions = options.filter((option: Option) => option.filiere_id === filiereId);
    console.log(`Options pour la filière ${filiereId}:`, filiereOptions);
    return filiereOptions;
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette filière ?')) {
      try {
        await apiService.deleteFiliere(id);
        setPrograms(programs.filter(program => program.id !== id));
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddProgram = () => {
    setShowAddModal(true);
  };

  const handleAddProgramSubmit = async (data: any) => {
    try {
      await apiService.createFiliere(data);
      await loadData();
      setShowAddModal(false);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'ajout de la filière');
    }
  };

  const handleEditProgram = (id: number) => {
    alert(`Modification de la filière ${id} à implémenter`);
  };

  const handleAddOption = (filiereId: number) => {
    alert(`Ajout d'une option pour la filière ${filiereId} à implémenter`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center bg-white rounded-xl shadow-lg p-8 max-w-sm mx-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-6"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Chargement en cours</h3>
          <p className="text-gray-600 text-sm mb-4">Récupération des données des programmes...</p>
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
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Filières</h1>
          <p className="text-gray-600 mt-1">Gérez les filières d'études et leurs programmes</p>
        </div>
        <button
          onClick={handleAddProgram}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ajouter une filière
        </button>
      </div>

      {/* Barre de recherche */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Rechercher une filière..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Tableau des filières */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nom
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Département
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Niveau
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Durée
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Options
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredPrograms.map((program: Filiere) => (
                <tr key={program.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {program.code}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <div className="font-medium">{program.nom}</div>
                      {program.description && (
                        <div className="text-gray-500 text-xs mt-1 line-clamp-2">
                          {program.description}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {program.departement || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                      {program.niveau || '-'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {program.duree ? `${program.duree} an(s)` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div className="flex flex-wrap gap-1">
                      {getOptionsByFiliere(program.id).map((option: Option) => (
                        <span
                          key={option.id}
                          className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded"
                          title={option.nom}
                        >
                          {option.code}
                        </span>
                      ))}
                      {getOptionsByFiliere(program.id).length === 0 && (
                        <span className="text-gray-400 text-xs">Aucune option</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEditProgram(program.id)}
                        className="text-yellow-600 hover:text-yellow-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(program.id)}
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

        {filteredPrograms.length === 0 && (
          <div className="text-center py-12">
            <GraduationCap className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune filière trouvée</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm
                ? 'Essayez de modifier votre recherche'
                : 'Commencez par ajouter des filières'}
            </p>
            {!searchTerm && (
              <button
                onClick={handleAddProgram}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
              >
                Ajouter la première filière
              </button>
            )}
          </div>
        )}
      </div>

      {/* Add Program Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter une filière"
      >
        <AddProgramForm
          onSubmit={handleAddProgramSubmit}
          onCancel={() => setShowAddModal(false)}
        />
      </Modal>
    </div>
  );
}
