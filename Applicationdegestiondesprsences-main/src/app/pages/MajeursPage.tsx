import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, ChevronDown, ChevronRight, AlertCircle, Users, BookOpen, FolderTree } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddFiliereOptionForm from '../components/forms/AddFiliereOptionForm';
import EditFiliereForm from '../components/forms/EditFiliereForm';
import AddOptionForm from '../components/forms/AddOptionForm';

interface Filiere {
  id: number;
  nom: string;
  code: string;
}

interface Option {
  id: number;
  nom: string;
  code: string;
  filiere_id: number;
}

export default function MajeursPage() {
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [options, setOptions] = useState<Option[]>([]);
  const [expandedFiliere, setExpandedFiliere] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingFiliereId, setEditingFiliereId] = useState<number | null>(null);
  const [addingOptionFiliereId, setAddingOptionFiliereId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      const [filieresData, optionsData] = await Promise.all([
        apiService.getFilieres(),
        apiService.getOptions()
      ]);

      console.log('Filières chargées:', filieresData);
      console.log('Options chargées:', optionsData);

      setFilieres(filieresData);
      setOptions(optionsData);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const toggleFiliere = (id: number) => {
    console.log(`Toggle filière ${id}, actuellement étendue: ${expandedFiliere === id}`);
    setExpandedFiliere(expandedFiliere === id ? null : id);
  };

  const handleAddFiliere = () => {
    setShowAddModal(true);
  };

  const handleAddFiliereSubmit = async (data: { filiere: Filiere; options: Option[] }) => {
    try {
      setLoading(true);

      // Créer la filière d'abord
      const newFiliere = await apiService.createFiliere(data.filiere);

      // Créer les options si elles existent
      if (data.options.length > 0) {
        const optionsWithFiliereId = data.options.map(option => ({
          ...option,
          filiere_id: newFiliere.id
        }));

        await Promise.all(
          optionsWithFiliereId.map(option => apiService.createOption(option))
        );
      }

      // Recharger les données
      await loadData();
      setShowAddModal(false);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'ajout de la filière et/ou des options');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const optionsToDelete = getOptionsByFiliere(id);
    const confirmMessage = optionsToDelete.length > 0
      ? `Êtes-vous sûr de vouloir supprimer cette filière et ses ${optionsToDelete.length} option${optionsToDelete.length > 1 ? 's' : ''} associée${optionsToDelete.length > 1 ? 's' : ''} ?`
      : 'Êtes-vous sûr de vouloir supprimer cette filière ?';

    if (window.confirm(confirmMessage)) {
      try {
        await apiService.deleteFiliere(id);
        setFilieres(filieres.filter(filiere => filiere.id !== id));
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleEditFiliere = (id: number) => {
    setEditingFiliereId(id);
  };

  const handleEditFiliereSubmit = async (data: any) => {
    try {
      await apiService.updateFiliere(editingFiliereId!, data);
      setEditingFiliereId(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la modification');
    }
  };

  const handleAddOption = (filiereId: number) => {
    setAddingOptionFiliereId(filiereId);
  };

  const handleAddOptionSubmit = async (data: any) => {
    try {
      await apiService.createOption(data);
      setAddingOptionFiliereId(null);
      await loadData();
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création de l\'option');
    }
  };

  const handleDeleteOption = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette option ?')) {
      try {
        await apiService.deleteOption(id);
        await loadData();
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression de l\'option');
      }
    }
  };

  // Grouper les options par filière
  const getOptionsByFiliere = (filiereId: number) => {
    console.log(`=== Recherche options pour filière ${filiereId} ===`);
    console.log('Toutes les options disponibles:', options);

    const filiereOptions = options.filter(option =>
      option.filiere_id === filiereId ||
      option.filiere_id === filiereId.toString()
    );

    console.log(`Options trouvées pour filière ${filiereId}:`, filiereOptions);
    console.log(`=== Fin recherche pour filière ${filiereId} ===`);

    return filiereOptions;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center bg-white rounded-xl shadow-lg p-8 max-w-sm mx-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-6"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Chargement en cours</h3>
          <p className="text-gray-600 text-sm mb-4">Récupération des données des filières...</p>
          <div className="flex items-center justify-center space-x-2">
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce"></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* En-tête */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestion des Filières & Options</h1>
            <p className="text-gray-600 mt-1">Organisez les filières et leurs options</p>
          </div>
          <button
            onClick={handleAddFiliere}
            className="flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
          >
            <Plus className="w-5 h-5 mr-2" />
            Ajouter une filière
          </button>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
            <p className="text-sm font-medium text-blue-600 mb-1">Total Filières</p>
            <p className="text-3xl font-bold text-blue-900">{filieres.length}</p>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
            <p className="text-sm font-medium text-purple-600 mb-1">Total Options</p>
            <p className="text-3xl font-bold text-purple-900">
              {options.length}
            </p>
          </div>
        </div>

        {/* Liste des filières */}
        <div className="space-y-4">
          {filieres.length === 0 ? (
            <div className="text-center py-12">
              <FolderTree className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune filière trouvée</h3>
              <p className="mt-1 text-sm text-gray-500">
                Commencez par ajouter une filière pour organiser vos options
              </p>
            </div>
          ) : (
            filieres.map((filiere) => (
              <div
                key={filiere.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
              >
                {/* En-tête de la filière */}
                <div className="p-6 bg-gradient-to-r from-blue-50 to-white border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                        <FolderTree className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {filiere.nom}
                          </h3>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {filiere.code}
                          </span>
                          <span className={`text-sm ${getOptionsByFiliere(filiere.id).length > 0 ? 'text-green-600 font-semibold' : 'text-gray-500'}`}>
                            {getOptionsByFiliere(filiere.id).length} option{getOptionsByFiliere(filiere.id).length !== 1 ? 's' : ''}
                            {getOptionsByFiliere(filiere.id).length > 0 && ' ✓'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleEditFiliere(filiere.id)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(filiere.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleFiliere(filiere.id)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title={getOptionsByFiliere(filiere.id).length > 0 ? "Voir les options" : "Voir les options (aucune pour le moment)"}
                        >
                          <ChevronRight
                            className={`w-5 h-5 transition-transform ${expandedFiliere === filiere.id ? 'rotate-90' : ''}`}
                          />
                        </button>
                        {getOptionsByFiliere(filiere.id).length === 0 && (
                          <button
                            onClick={() => handleAddOption(filiere.id)}
                            className="flex items-center px-3 py-1.5 text-sm bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Ajouter la première option
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Options (si la filière est étendue) */}
                {(() => {
                  const shouldShow = expandedFiliere === filiere.id;
                  const options = getOptionsByFiliere(filiere.id);
                  console.log(`=== Affichage section options pour filière ${filiere.id} ===`);
                  console.log(`Devrait afficher: ${shouldShow}`);
                  console.log(`Options à afficher:`, options);
                  console.log(`Nombre d'options: ${options.length}`);
                  console.log(`=== Fin affichage section options ===`);

                  return shouldShow;
                })() && (
                    <div className="p-6 bg-gray-50">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-sm font-semibold text-gray-700 uppercase">
                          Options disponibles ({getOptionsByFiliere(filiere.id).length})
                        </h4>
                        <button
                          onClick={() => handleAddOption(filiere.id)}
                          className="flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Ajouter une option
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {getOptionsByFiliere(filiere.id).map((option) => (
                          <div
                            key={option.id}
                            className="bg-white rounded-lg border border-gray-200 p-4 hover:border-blue-300 hover:shadow-md transition-all"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <h5 className="font-semibold text-gray-900">{option.nom}</h5>
                                <p className="text-sm text-gray-500 mt-1">Code: {option.code}</p>
                              </div>
                              <div className="flex gap-1">
                                <button className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors">
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteOption(option.id)}
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      {getOptionsByFiliere(filiere.id).length === 0 && (
                        <div className="text-center py-8">
                          <p className="text-gray-500 text-sm">
                            Cette filière n'a pas d'options spécifiques
                          </p>
                          <button className="mt-3 flex items-center mx-auto px-3 py-1.5 text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors">
                            <Plus className="w-4 h-4 mr-1" />
                            Ajouter la première option
                          </button>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            ))
          )}
        </div>

        {/* Add Student Modal - moved inside space-y-6 container */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Ajouter une filière et ses options"
        >
          <AddFiliereOptionForm
            onSubmit={handleAddFiliereSubmit}
            onCancel={() => setShowAddModal(false)}
          />
        </Modal>

        {/* Student Detail View */}
        <Modal
          isOpen={editingFiliereId !== null}
          onClose={() => setEditingFiliereId(null)}
          title="Modifier une filière"
        >
          <EditFiliereForm
            filiereId={editingFiliereId!}
            onSubmit={handleEditFiliereSubmit}
            onCancel={() => setEditingFiliereId(null)}
          />
        </Modal>

        {/* Modal d'ajout d'option */}
        <Modal
          isOpen={addingOptionFiliereId !== null}
          onClose={() => setAddingOptionFiliereId(null)}
          title="Ajouter une option"
        >
          <AddOptionForm
            filiereId={addingOptionFiliereId!}
            onSubmit={handleAddOptionSubmit}
            onCancel={() => setAddingOptionFiliereId(null)}
          />
        </Modal>

        {/* Message d'erreur */}
        {error && (
          <div className="fixed bottom-4 right-4 bg-red-50 border border-red-200 rounded-lg p-4 max-w-sm">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
