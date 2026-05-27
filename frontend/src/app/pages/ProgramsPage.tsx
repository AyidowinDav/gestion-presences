import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, GraduationCap, AlertCircle } from 'lucide-react';
import apiService, { Option } from '../services/api';
import Modal from '../components/Modal';
import AddProgramForm from '../components/forms/AddProgramForm';
import EditFiliereForm from '../components/forms/EditFiliereForm';

interface Filiere {
  id: number;
  code: string;
  nom: string;
  option_id?: number;
  option?: { id: number; nom: string; code: string };
}

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Filiere[]>([]);
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalError, setAddModalError] = useState('');
  const [editingProgramId, setEditingProgramId] = useState<number | null>(null);
  const [editModalError, setEditModalError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [programsData, optionsData] = await Promise.all([
        apiService.getFilieres(),
        apiService.getOptions(),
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

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette filière ?')) {
      try {
        await apiService.deleteFiliere(id);
        await loadData();
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddProgram = () => {
    setAddModalError('');
    setShowAddModal(true);
  };

  const handleAddProgramSubmit = async (data: {
    nom: string;
    code: string;
    option_id?: number;
    newOption?: { nom: string; code: string };
  }) => {
    setAddModalError('');
    try {
      let option_id = data.option_id;

      if (data.newOption) {
        const createdOption = await apiService.createOption(data.newOption);
        option_id = createdOption.id;
      }

      await apiService.createFiliere({ nom: data.nom, code: data.code, option_id });
      await loadData();
      setShowAddModal(false);
    } catch (err: any) {
      setAddModalError(err.message || "Erreur lors de l'ajout de la filière");
      throw err; // relancé pour que le formulaire réactive le bouton
    }
  };

  const handleEditProgram = (id: number) => {
    setEditModalError('');
    setEditingProgramId(id);
  };

  const handleEditProgramSubmit = async (data: {
    nom: string;
    code: string;
    option_id?: number | null;
    newOption?: { nom: string; code: string };
  }) => {
    setEditModalError('');
    try {
      let option_id: number | null | undefined = data.option_id;

      if (data.newOption) {
        const created = await apiService.createOption(data.newOption);
        option_id = created.id;
      }

      await apiService.updateFiliere(editingProgramId!, {
        nom: data.nom,
        code: data.code,
        option_id: option_id ?? undefined,
      });

      setEditingProgramId(null);
      await loadData();
    } catch (err: any) {
      setEditModalError(err.message || 'Erreur lors de la modification de la filière');
      throw err;
    }
  };

  const editingFiliere = programs.find(p => p.id === editingProgramId);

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
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Filières</h1>
          <p className="text-gray-600 mt-1">Gérez les filières d'études et leurs programmes</p>
        </div>
        <button
          onClick={handleAddProgram}
          className="flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20"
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
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
          />
        </div>
      </div>

      {/* Tableau des filières */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Option</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500 text-sm">Chargement...</td>
                </tr>
              ) : (
                filteredPrograms.map((program: Filiere) => (
                  <tr key={program.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {program.code}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {program.nom}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {program.option ? (
                        <span className="px-2 py-1 text-xs bg-gray-100 text-slate-800 rounded" title={program.option.nom}>
                          {program.option.code} — {program.option.nom}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Aucune option</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button onClick={() => handleEditProgram(program.id)} className="text-slate-700 hover:text-slate-900">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(program.id)} className="text-slate-700 hover:text-slate-900">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredPrograms.length === 0 && (
          <div className="text-center py-12">
            <GraduationCap className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune filière trouvée</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'Essayez de modifier votre recherche' : 'Commencez par ajouter des filières'}
            </p>
            {!searchTerm && (
              <button
                onClick={handleAddProgram}
                className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20"
              >
                Ajouter la première filière
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modal Ajout */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter une filière"
      >
        <AddProgramForm
          existingOptions={options}
          submitError={addModalError}
          onSubmit={handleAddProgramSubmit}
          onCancel={() => setShowAddModal(false)}
        />
      </Modal>

      {/* Modal Modification */}
      {editingProgramId && editingFiliere && (
        <Modal
          isOpen={true}
          onClose={() => setEditingProgramId(null)}
          title="Modifier une filière"
        >
          <EditFiliereForm
            filiereId={editingProgramId}
            initialFiliere={{ nom: editingFiliere.nom, code: editingFiliere.code }}
            initialOption={editingFiliere.option ?? null}
            existingOptions={options}
            submitError={editModalError}
            onSubmit={handleEditProgramSubmit}
            onCancel={() => setEditingProgramId(null)}
          />
        </Modal>
      )}
    </div>
  );
}





