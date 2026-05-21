import { useState } from 'react';
import { Plus, Edit, Trash2, ChevronRight, AlertCircle, FolderTree } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddFiliereOptionForm from '../components/forms/AddFiliereOptionForm';
import AddOptionForm from '../components/forms/AddOptionForm';
import { useAppData } from '../context/AppDataContext';

export default function MajeursPage() {
  const { data, loading, error: contextError, refreshFilieres } = useAppData();
  const options = data.options;
  const filieres = data.filieres;
  const [localError, setLocalError] = useState('');
  const error = localError || contextError;

  const [expandedOption, setExpandedOption] = useState<number | null>(null);
  const [showAddOptionModal, setShowAddOptionModal] = useState(false);
  const [editingOption, setEditingOption] = useState<{ id: number; nom: string; code: string } | null>(null);
  const [editOptionErrors, setEditOptionErrors] = useState<{ nom?: string; code?: string }>({});
  const [addingFiliereOptionId, setAddingFiliereOptionId] = useState<number | null>(null);
  const [editingFiliere, setEditingFiliere] = useState<{ id: number; nom: string; code: string } | null>(null);
  const [editFiliereErrors, setEditFiliereErrors] = useState<{ nom?: string; code?: string }>({});
  // Ajout filière inline dans le modal d'édition d'option
  const [showInlineAddFiliere, setShowInlineAddFiliere] = useState(false);
  const [inlineFiliereData, setInlineFiliereData] = useState({ nom: '', code: '' });
  const [inlineFiliereErrors, setInlineFiliereErrors] = useState<{ nom?: string; code?: string }>({});

  const toggleOption = (id: number) => {
    setExpandedOption(expandedOption === id ? null : id);
  };

  const getFilieresForOption = (optionId: number) => {
    return filieres.filter(f => f.option_id === optionId);
  };

  // ── Création d'une option (+ ses filières initiales)
  const handleAddOptionSubmit = async (data: any) => {
    try {
      const newOption = await apiService.createOption({ nom: data.option.nom, code: data.option.code });
      if (data.filieres?.length > 0) {
        await Promise.all(
          data.filieres.map((f: any) =>
            apiService.createFiliere({ nom: f.nom, code: f.code, option_id: newOption.id })
          )
        );
      }
      await refreshFilieres();
      setShowAddOptionModal(false);
      setLocalError('');
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de l\'ajout');
    }
  };

  // ── Suppression d'une option
  const handleDeleteOption = async (id: number) => {
    const count = getFilieresForOption(id).length;
    const msg = count > 0
      ? `Cette option contient ${count} filière(s). Les filières seront détachées. Confirmer ?`
      : 'Êtes-vous sûr de vouloir supprimer cette option ?';
    if (window.confirm(msg)) {
      try {
        await apiService.deleteOption(id);
        await refreshFilieres();
        setLocalError('');
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  // ── Modification d'une option
  const handleEditOptionSubmit = async () => {
    if (!editingOption) return;
    const errors: { nom?: string; code?: string } = {};
    if (!editingOption.nom.trim()) errors.nom = 'Requis';
    if (!editingOption.code.trim()) errors.code = 'Requis';
    if (Object.keys(errors).length > 0) { setEditOptionErrors(errors); return; }
    try {
      await apiService.updateOption(editingOption.id, { nom: editingOption.nom.trim(), code: editingOption.code.trim().toUpperCase() });
      setEditingOption(null);
      setEditOptionErrors({});
      setShowInlineAddFiliere(false);
      setInlineFiliereData({ nom: '', code: '' });
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la modification de l\'option');
    }
  };

  // ── Ajout filière inline depuis le modal d'édition d'option
  const handleInlineAddFiliere = async () => {
    if (!editingOption) return;
    const errors: { nom?: string; code?: string } = {};
    if (!inlineFiliereData.nom.trim()) errors.nom = 'Requis';
    if (!inlineFiliereData.code.trim()) errors.code = 'Requis';
    if (Object.keys(errors).length > 0) { setInlineFiliereErrors(errors); return; }
    try {
      await apiService.createFiliere({ nom: inlineFiliereData.nom.trim(), code: inlineFiliereData.code.trim().toUpperCase(), option_id: editingOption.id });
      setInlineFiliereData({ nom: '', code: '' });
      setInlineFiliereErrors({});
      setShowInlineAddFiliere(false);
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la création de la filière');
    }
  };

  // ── Modification filière inline depuis le modal d'édition d'option
  const handleInlineEditFiliereSubmit = async () => {
    if (!editingFiliere) return;
    const errors: { nom?: string; code?: string } = {};
    if (!editingFiliere.nom.trim()) errors.nom = 'Requis';
    if (!editingFiliere.code.trim()) errors.code = 'Requis';
    if (Object.keys(errors).length > 0) { setEditFiliereErrors(errors); return; }
    try {
      await apiService.updateFiliere(editingFiliere.id, { nom: editingFiliere.nom.trim(), code: editingFiliere.code.trim().toUpperCase() });
      setEditingFiliere(null);
      setEditFiliereErrors({});
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la modification de la filière');
    }
  };

  // ── Ajout d'une filière dans une option
  const handleAddFiliereSubmit = async (data: any) => {
    try {
      await apiService.createFiliere({ nom: data.nom, code: data.code, option_id: addingFiliereOptionId! });
      setAddingFiliereOptionId(null);
      setLocalError('');
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la création de la filière');
    }
  };

  // ── Suppression d'une filière
  const handleDeleteFiliere = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette filière ?')) {
      try {
        await apiService.deleteFiliere(id);
        await refreshFilieres();
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression de la filière');
      }
    }
  };


  return (
    <>
      <div className="space-y-6">
        {/* En-tête */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestion des Options & Filières</h1>
            <p className="text-gray-600 mt-1">Une option regroupe plusieurs filières</p>
          </div>
          <button
            onClick={() => setShowAddOptionModal(true)}
            className="flex items-center px-4 py-2 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20"
          >
            <Plus className="w-5 h-5 mr-2" />
            Ajouter une option
          </button>
        </div>

        {error && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-slate-500 mr-2 flex-shrink-0" />
              <p className="text-slate-700 text-sm">{error}</p>
            </div>
            <button onClick={() => setLocalError('')} className="ml-4 text-slate-500 hover:text-slate-700 text-lg font-bold">×</button>
          </div>
        )}

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Options</p>
            <p className="text-3xl font-bold text-gray-900">{options.length}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Filières</p>
            <p className="text-3xl font-bold text-gray-900">{filieres.length}</p>
          </div>
        </div>

        {/* Liste des options */}
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12 text-gray-400">Chargement en cours...</div>
          ) : options.length === 0 ? (
            <div className="text-center py-12">
              <FolderTree className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune option trouvée</h3>
              <p className="mt-1 text-sm text-gray-500">Commencez par ajouter une option</p>
            </div>
          ) : (
            options.map((option) => {
              const optionFilieres = getFilieresForOption(option.id);
              return (
                <div key={option.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  {/* En-tête de l'option */}
                  <div className="p-6 bg-gray-50 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-slate-900 rounded-lg flex items-center justify-center">
                          <FolderTree className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="text-lg font-semibold text-gray-900">{option.nom}</h3>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-slate-800">
                              {option.code}
                            </span>
                            <span className={`text-sm ${optionFilieres.length > 0 ? 'text-slate-700 font-semibold' : 'text-gray-500'}`}>
                              {optionFilieres.length} filière{optionFilieres.length !== 1 ? 's' : ''}
                              {optionFilieres.length > 0 && ' ✓'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { setEditingOption({ id: option.id, nom: option.nom, code: option.code }); setEditOptionErrors({}); }}
                          className="text-slate-700 hover:text-slate-900"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteOption(option.id)}
                          className="p-2 text-slate-700 hover:bg-gray-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => toggleOption(option.id)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <ChevronRight className={`w-5 h-5 transition-transform ${expandedOption === option.id ? 'rotate-90' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Filières (si l'option est étendue) */}
                  {expandedOption === option.id && (
                    <div className="p-6 bg-gray-50">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-sm font-semibold text-gray-700 uppercase">
                          Filières ({optionFilieres.length})
                        </h4>
                        <button
                          onClick={() => setAddingFiliereOptionId(option.id)}
                          className="flex items-center px-3 py-1.5 text-sm bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Ajouter une filière
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {optionFilieres.map((filiere) => (
                          <div key={filiere.id} className="bg-white rounded-lg border border-gray-200 p-4 hover:border-slate-300 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h5 className="font-semibold text-gray-900">{filiere.nom}</h5>
                                <p className="text-sm text-gray-500 mt-1">Code : {filiere.code}</p>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => { setEditingFiliere({ id: filiere.id, nom: filiere.nom, code: filiere.code }); setEditFiliereErrors({}); }}
                                  className="p-1.5 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteFiliere(filiere.id)}
                                  className="p-1.5 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      {optionFilieres.length === 0 && (
                        <div className="text-center py-8 text-gray-500 text-sm">
                          Aucune filière dans cette option.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Modal ajout option + filières */}
        <Modal isOpen={showAddOptionModal} onClose={() => setShowAddOptionModal(false)} title="Ajouter une option et ses filières">
          <AddFiliereOptionForm
            onSubmit={handleAddOptionSubmit}
            onCancel={() => setShowAddOptionModal(false)}
          />
        </Modal>

        {/* Modal modification option */}
        <Modal
          isOpen={editingOption !== null}
          onClose={() => { setEditingOption(null); setEditOptionErrors({}); setShowInlineAddFiliere(false); setInlineFiliereData({ nom: '', code: '' }); setEditingFiliere(null); }}
          title="Modifier l'option"
        >
          {editingOption && (
            <div className="space-y-5">
              {/* Champs de l'option */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3">
                <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Option</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={editingOption.nom}
                      onChange={(e) => setEditingOption(prev => prev ? { ...prev, nom: e.target.value } : prev)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${editOptionErrors.nom ? 'border-slate-400' : 'border-gray-300'}`}
                    />
                    {editOptionErrors.nom && <p className="text-slate-700 text-xs mt-1">{editOptionErrors.nom}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={editingOption.code}
                      onChange={(e) => setEditingOption(prev => prev ? { ...prev, code: e.target.value.toUpperCase() } : prev)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${editOptionErrors.code ? 'border-slate-400' : 'border-gray-300'}`}
                      maxLength={15}
                    />
                    {editOptionErrors.code && <p className="text-slate-700 text-xs mt-1">{editOptionErrors.code}</p>}
                  </div>
                </div>
              </div>

              {/* Filières liées */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    Filières ({getFilieresForOption(editingOption.id).length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => { setShowInlineAddFiliere(true); setInlineFiliereData({ nom: '', code: '' }); setInlineFiliereErrors({}); }}
                    className="flex items-center px-2.5 py-1 text-xs bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Ajouter
                  </button>
                </div>

                <div className="space-y-2">
                  {getFilieresForOption(editingOption.id).map(f => (
                    <div key={f.id}>
                      {editingFiliere?.id === f.id ? (
                        /* Édition inline d'une filière */
                        <div className="bg-white p-3 rounded-lg border border-slate-300 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <input
                                type="text"
                                value={editingFiliere.nom}
                                onChange={(e) => setEditingFiliere(prev => prev ? { ...prev, nom: e.target.value } : prev)}
                                className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${editFiliereErrors.nom ? 'border-slate-400' : 'border-gray-300'}`}
                                placeholder="Nom"
                              />
                              {editFiliereErrors.nom && <p className="text-slate-700 text-xs mt-0.5">{editFiliereErrors.nom}</p>}
                            </div>
                            <div>
                              <input
                                type="text"
                                value={editingFiliere.code}
                                onChange={(e) => setEditingFiliere(prev => prev ? { ...prev, code: e.target.value.toUpperCase() } : prev)}
                                className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${editFiliereErrors.code ? 'border-slate-400' : 'border-gray-300'}`}
                                placeholder="Code"
                                maxLength={15}
                              />
                              {editFiliereErrors.code && <p className="text-slate-700 text-xs mt-0.5">{editFiliereErrors.code}</p>}
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button onClick={() => { setEditingFiliere(null); setEditFiliereErrors({}); }} className="px-2.5 py-1 text-xs text-gray-600 border border-gray-300 rounded hover:bg-gray-50">Annuler</button>
                            <button onClick={handleInlineEditFiliereSubmit} className="px-2.5 py-1 text-xs bg-slate-900 text-white rounded hover:bg-slate-800">Enregistrer</button>
                          </div>
                        </div>
                      ) : (
                        /* Affichage normal d'une filière */
                        <div className="bg-white px-3 py-2 rounded-lg border border-gray-200 flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-gray-900">{f.nom}</span>
                            <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{f.code}</span>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => { setEditingFiliere({ id: f.id, nom: f.nom, code: f.code }); setEditFiliereErrors({}); setShowInlineAddFiliere(false); }}
                              className="p-1 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteFiliere(f.id)}
                              className="p-1 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Formulaire inline ajout filière */}
                  {showInlineAddFiliere && (
                    <div className="bg-white p-3 rounded-lg border border-slate-300 space-y-2">
                      <p className="text-xs font-medium text-slate-700">Nouvelle filière</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <input
                            type="text"
                            value={inlineFiliereData.nom}
                            onChange={(e) => { setInlineFiliereData(p => ({ ...p, nom: e.target.value })); setInlineFiliereErrors(p => ({ ...p, nom: '' })); }}
                            className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${inlineFiliereErrors.nom ? 'border-slate-400' : 'border-gray-300'}`}
                            placeholder="Nom"
                          />
                          {inlineFiliereErrors.nom && <p className="text-slate-700 text-xs mt-0.5">{inlineFiliereErrors.nom}</p>}
                        </div>
                        <div>
                          <input
                            type="text"
                            value={inlineFiliereData.code}
                            onChange={(e) => { setInlineFiliereData(p => ({ ...p, code: e.target.value.toUpperCase() })); setInlineFiliereErrors(p => ({ ...p, code: '' })); }}
                            className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${inlineFiliereErrors.code ? 'border-slate-400' : 'border-gray-300'}`}
                            placeholder="Code"
                            maxLength={15}
                          />
                          {inlineFiliereErrors.code && <p className="text-slate-700 text-xs mt-0.5">{inlineFiliereErrors.code}</p>}
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button onClick={() => { setShowInlineAddFiliere(false); setInlineFiliereData({ nom: '', code: '' }); }} className="px-2.5 py-1 text-xs text-gray-600 border border-gray-300 rounded hover:bg-gray-50">Annuler</button>
                        <button onClick={handleInlineAddFiliere} className="px-2.5 py-1 text-xs bg-slate-900 text-white rounded hover:bg-slate-800">Ajouter</button>
                      </div>
                    </div>
                  )}

                  {getFilieresForOption(editingOption.id).length === 0 && !showInlineAddFiliere && (
                    <p className="text-center text-xs text-gray-500 py-3 italic">Aucune filière. Cliquez sur "Ajouter" pour en créer une.</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
                <button
                  onClick={() => { setEditingOption(null); setEditOptionErrors({}); setShowInlineAddFiliere(false); setEditingFiliere(null); }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Fermer
                </button>
                <button onClick={handleEditOptionSubmit} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
                  Enregistrer l'option
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* Modal ajout filière dans une option */}
        <Modal isOpen={addingFiliereOptionId !== null} onClose={() => setAddingFiliereOptionId(null)} title="Ajouter une filière">
          <AddOptionForm
            optionId={addingFiliereOptionId!}
            onSubmit={handleAddFiliereSubmit}
            onCancel={() => setAddingFiliereOptionId(null)}
          />
        </Modal>
      </div>
    </>
  );
}





