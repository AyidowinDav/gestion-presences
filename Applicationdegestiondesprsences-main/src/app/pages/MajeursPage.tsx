import { useState } from 'react';
import { Plus, Edit, Trash2, ChevronRight, AlertCircle, FolderTree } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddFiliereOptionForm from '../components/forms/AddFiliereOptionForm';
import AddOptionForm from '../components/forms/AddOptionForm';
import { useAppData } from '../context/AppDataContext';

export default function MajeursPage() {
  const { data, loading, error: contextError, refreshFilieres } = useAppData();
  const filieres = data.filieres;
  const options  = data.options;
  const [localError, setLocalError] = useState('');
  const error = localError || contextError;

  const [expandedFiliere, setExpandedFiliere] = useState<number | null>(null);
  const [showAddFiliereModal, setShowAddFiliereModal] = useState(false);
  const [editingFiliere, setEditingFiliere] = useState<{ id: number; nom: string; code: string } | null>(null);
  const [editFiliereErrors, setEditFiliereErrors] = useState<{ nom?: string; code?: string }>({});
  const [addingOptionFiliereId, setAddingOptionFiliereId] = useState<number | null>(null);
  const [editingOption, setEditingOption] = useState<{ id: number; nom: string; code: string } | null>(null);
  const [editOptionErrors, setEditOptionErrors] = useState<{ nom?: string; code?: string }>({});
  const [showInlineAddOption, setShowInlineAddOption] = useState(false);
  const [inlineOptionData, setInlineOptionData] = useState({ nom: '', code: '' });
  const [inlineOptionErrors, setInlineOptionErrors] = useState<{ nom?: string; code?: string }>({});

  const toggleFiliere = (id: number) => {
    setExpandedFiliere(expandedFiliere === id ? null : id);
  };

  const getOptionsForFiliere = (filiereId: number) =>
    options.filter(o => o.filiere_id === filiereId);

  // ── Création d'une filière (+ ses options initiales)
  const handleAddFiliereSubmit = async (data: any) => {
    try {
      const newFiliere = await apiService.createFiliere({ nom: data.filiere.nom, code: data.filiere.code });
      if (data.options?.length > 0) {
        await Promise.all(
          data.options.map((o: any) =>
            apiService.createOption({ nom: o.nom, code: o.code, filiere_id: newFiliere.id })
          )
        );
      }
      await refreshFilieres();
      setShowAddFiliereModal(false);
      setLocalError('');
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de l\'ajout');
    }
  };

  // ── Suppression d'une filière
  const handleDeleteFiliere = async (id: number) => {
    const count = getOptionsForFiliere(id).length;
    const msg = count > 0
      ? `Cette filière contient ${count} option(s). Supprimez-les d'abord.`
      : 'Êtes-vous sûr de vouloir supprimer cette filière ?';
    if (count > 0) { setLocalError(msg); return; }
    if (window.confirm(msg)) {
      try {
        await apiService.deleteFiliere(id);
        await refreshFilieres();
        setLocalError('');
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  // ── Modification d'une filière
  const handleEditFiliereSubmit = async () => {
    if (!editingFiliere) return;
    const errors: { nom?: string; code?: string } = {};
    if (!editingFiliere.nom.trim()) errors.nom = 'Requis';
    if (!editingFiliere.code.trim()) errors.code = 'Requis';
    if (Object.keys(errors).length > 0) { setEditFiliereErrors(errors); return; }
    try {
      await apiService.updateFiliere(editingFiliere.id, { nom: editingFiliere.nom.trim(), code: editingFiliere.code.trim().toUpperCase() });
      setEditingFiliere(null);
      setEditFiliereErrors({});
      setShowInlineAddOption(false);
      setInlineOptionData({ nom: '', code: '' });
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la modification');
    }
  };

  // ── Ajout option inline depuis le modal d'édition de filière
  const handleInlineAddOption = async () => {
    if (!editingFiliere) return;
    const errors: { nom?: string; code?: string } = {};
    if (!inlineOptionData.nom.trim()) errors.nom = 'Requis';
    if (!inlineOptionData.code.trim()) errors.code = 'Requis';
    if (Object.keys(errors).length > 0) { setInlineOptionErrors(errors); return; }
    try {
      await apiService.createOption({ nom: inlineOptionData.nom.trim(), code: inlineOptionData.code.trim().toUpperCase(), filiere_id: editingFiliere.id });
      setInlineOptionData({ nom: '', code: '' });
      setInlineOptionErrors({});
      setShowInlineAddOption(false);
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la création de l\'option');
    }
  };

  // ── Modification option inline
  const handleInlineEditOptionSubmit = async () => {
    if (!editingOption) return;
    const errors: { nom?: string; code?: string } = {};
    if (!editingOption.nom.trim()) errors.nom = 'Requis';
    if (!editingOption.code.trim()) errors.code = 'Requis';
    if (Object.keys(errors).length > 0) { setEditOptionErrors(errors); return; }
    try {
      await apiService.updateOption(editingOption.id, { nom: editingOption.nom.trim(), code: editingOption.code.trim().toUpperCase() });
      setEditingOption(null);
      setEditOptionErrors({});
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la modification de l\'option');
    }
  };

  // ── Ajout d'une option depuis le modal dédié
  const handleAddOptionSubmit = async (data: any) => {
    try {
      await apiService.createOption({ nom: data.nom, code: data.code, filiere_id: addingOptionFiliereId! });
      setAddingOptionFiliereId(null);
      setLocalError('');
      await refreshFilieres();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la création de l\'option');
    }
  };

  // ── Suppression d'une option
  const handleDeleteOption = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette option ?')) {
      try {
        await apiService.deleteOption(id);
        await refreshFilieres();
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression de l\'option');
      }
    }
  };

  return (
    <>
      <div className="space-y-6">
        {/* En-tête */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Gestion des Filières & Options</h1>
            <p className="text-gray-600 mt-1">Une filière regroupe plusieurs options</p>
          </div>
          <button
            onClick={() => setShowAddFiliereModal(true)}
            className="flex items-center px-4 py-2 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20"
          >
            <Plus className="w-5 h-5 mr-2" />
            Ajouter une filière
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
            <p className="text-sm font-medium text-gray-600 mb-1">Total Filières</p>
            <p className="text-3xl font-bold text-gray-900">{filieres.length}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <p className="text-sm font-medium text-gray-600 mb-1">Total Options</p>
            <p className="text-3xl font-bold text-gray-900">{options.length}</p>
          </div>
        </div>

        {/* Liste des filières */}
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-12 text-gray-400">Chargement en cours...</div>
          ) : filieres.length === 0 ? (
            <div className="text-center py-12">
              <FolderTree className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune filière trouvée</h3>
              <p className="mt-1 text-sm text-gray-500">Commencez par ajouter une filière</p>
            </div>
          ) : (
            filieres.map((filiere) => {
              const filiereOptions = getOptionsForFiliere(filiere.id);
              return (
                <div key={filiere.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  {/* En-tête de la filière */}
                  <div className="p-6 bg-gray-50 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-slate-900 rounded-lg flex items-center justify-center">
                          <FolderTree className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="text-lg font-semibold text-gray-900">{filiere.nom}</h3>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-slate-800">
                              {filiere.code}
                            </span>
                            <span className={`text-sm ${filiereOptions.length > 0 ? 'text-slate-700 font-semibold' : 'text-gray-500'}`}>
                              {filiereOptions.length} option{filiereOptions.length !== 1 ? 's' : ''}
                              {filiereOptions.length > 0 && ' ✓'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { setEditingFiliere({ id: filiere.id, nom: filiere.nom, code: filiere.code }); setEditFiliereErrors({}); }}
                          className="p-2 text-slate-700 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteFiliere(filiere.id)}
                          className="p-2 text-slate-700 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => toggleFiliere(filiere.id)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <ChevronRight className={`w-5 h-5 transition-transform ${expandedFiliere === filiere.id ? 'rotate-90' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Options (si la filière est étendue) */}
                  {expandedFiliere === filiere.id && (
                    <div className="p-6 bg-gray-50">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-sm font-semibold text-gray-700 uppercase">
                          Options ({filiereOptions.length})
                        </h4>
                        <button
                          onClick={() => setAddingOptionFiliereId(filiere.id)}
                          className="flex items-center px-3 py-1.5 text-sm bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Ajouter une option
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filiereOptions.map((option) => (
                          <div key={option.id} className="bg-white rounded-lg border border-gray-200 p-4 hover:border-slate-300 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h5 className="font-semibold text-gray-900">{option.nom}</h5>
                                <p className="text-sm text-gray-500 mt-1">Code : {option.code}</p>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => { setEditingOption({ id: option.id, nom: option.nom, code: option.code }); setEditOptionErrors({}); }}
                                  className="p-1.5 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteOption(option.id)}
                                  className="p-1.5 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      {filiereOptions.length === 0 && (
                        <div className="text-center py-8 text-gray-500 text-sm">
                          Aucune option dans cette filière.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Modal ajout filière + options */}
        <Modal isOpen={showAddFiliereModal} onClose={() => setShowAddFiliereModal(false)} title="Ajouter une filière et ses options">
          <AddFiliereOptionForm
            onSubmit={handleAddFiliereSubmit}
            onCancel={() => setShowAddFiliereModal(false)}
          />
        </Modal>

        {/* Modal modification filière */}
        <Modal
          isOpen={editingFiliere !== null}
          onClose={() => { setEditingFiliere(null); setEditFiliereErrors({}); setShowInlineAddOption(false); setInlineOptionData({ nom: '', code: '' }); setEditingOption(null); }}
          title="Modifier la filière"
        >
          {editingFiliere && (
            <div className="space-y-5">
              {/* Champs de la filière */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3">
                <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Filière</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={editingFiliere.nom}
                      onChange={(e) => setEditingFiliere(prev => prev ? { ...prev, nom: e.target.value } : prev)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${editFiliereErrors.nom ? 'border-slate-400' : 'border-gray-300'}`}
                    />
                    {editFiliereErrors.nom && <p className="text-slate-700 text-xs mt-1">{editFiliereErrors.nom}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={editingFiliere.code}
                      onChange={(e) => setEditingFiliere(prev => prev ? { ...prev, code: e.target.value.toUpperCase() } : prev)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${editFiliereErrors.code ? 'border-slate-400' : 'border-gray-300'}`}
                      maxLength={15}
                    />
                    {editFiliereErrors.code && <p className="text-slate-700 text-xs mt-1">{editFiliereErrors.code}</p>}
                  </div>
                </div>
              </div>

              {/* Options liées */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                    Options ({getOptionsForFiliere(editingFiliere.id).length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => { setShowInlineAddOption(true); setInlineOptionData({ nom: '', code: '' }); setInlineOptionErrors({}); }}
                    className="flex items-center px-2.5 py-1 text-xs bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Ajouter
                  </button>
                </div>

                <div className="space-y-2">
                  {getOptionsForFiliere(editingFiliere.id).map(o => (
                    <div key={o.id}>
                      {editingOption?.id === o.id ? (
                        <div className="bg-white p-3 rounded-lg border border-slate-300 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <input
                                type="text"
                                value={editingOption.nom}
                                onChange={(e) => setEditingOption(prev => prev ? { ...prev, nom: e.target.value } : prev)}
                                className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${editOptionErrors.nom ? 'border-slate-400' : 'border-gray-300'}`}
                                placeholder="Nom"
                              />
                              {editOptionErrors.nom && <p className="text-slate-700 text-xs mt-0.5">{editOptionErrors.nom}</p>}
                            </div>
                            <div>
                              <input
                                type="text"
                                value={editingOption.code}
                                onChange={(e) => setEditingOption(prev => prev ? { ...prev, code: e.target.value.toUpperCase() } : prev)}
                                className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${editOptionErrors.code ? 'border-slate-400' : 'border-gray-300'}`}
                                placeholder="Code"
                                maxLength={15}
                              />
                              {editOptionErrors.code && <p className="text-slate-700 text-xs mt-0.5">{editOptionErrors.code}</p>}
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button onClick={() => { setEditingOption(null); setEditOptionErrors({}); }} className="px-2.5 py-1 text-xs text-gray-600 border border-gray-300 rounded hover:bg-gray-50">Annuler</button>
                            <button onClick={handleInlineEditOptionSubmit} className="px-2.5 py-1 text-xs bg-slate-900 text-white rounded hover:bg-slate-800">Enregistrer</button>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white px-3 py-2 rounded-lg border border-gray-200 flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-gray-900">{o.nom}</span>
                            <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{o.code}</span>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => { setEditingOption({ id: o.id, nom: o.nom, code: o.code }); setEditOptionErrors({}); setShowInlineAddOption(false); }}
                              className="p-1 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteOption(o.id)}
                              className="p-1 text-slate-700 hover:bg-gray-50 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Formulaire inline ajout option */}
                  {showInlineAddOption && (
                    <div className="bg-white p-3 rounded-lg border border-slate-300 space-y-2">
                      <p className="text-xs font-medium text-slate-700">Nouvelle option</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <input
                            type="text"
                            value={inlineOptionData.nom}
                            onChange={(e) => { setInlineOptionData(p => ({ ...p, nom: e.target.value })); setInlineOptionErrors(p => ({ ...p, nom: '' })); }}
                            className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${inlineOptionErrors.nom ? 'border-slate-400' : 'border-gray-300'}`}
                            placeholder="Nom"
                          />
                          {inlineOptionErrors.nom && <p className="text-slate-700 text-xs mt-0.5">{inlineOptionErrors.nom}</p>}
                        </div>
                        <div>
                          <input
                            type="text"
                            value={inlineOptionData.code}
                            onChange={(e) => { setInlineOptionData(p => ({ ...p, code: e.target.value.toUpperCase() })); setInlineOptionErrors(p => ({ ...p, code: '' })); }}
                            className={`w-full px-2 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${inlineOptionErrors.code ? 'border-slate-400' : 'border-gray-300'}`}
                            placeholder="Code"
                            maxLength={15}
                          />
                          {inlineOptionErrors.code && <p className="text-slate-700 text-xs mt-0.5">{inlineOptionErrors.code}</p>}
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button onClick={() => { setShowInlineAddOption(false); setInlineOptionData({ nom: '', code: '' }); }} className="px-2.5 py-1 text-xs text-gray-600 border border-gray-300 rounded hover:bg-gray-50">Annuler</button>
                        <button onClick={handleInlineAddOption} className="px-2.5 py-1 text-xs bg-slate-900 text-white rounded hover:bg-slate-800">Ajouter</button>
                      </div>
                    </div>
                  )}

                  {getOptionsForFiliere(editingFiliere.id).length === 0 && !showInlineAddOption && (
                    <p className="text-center text-xs text-gray-500 py-3 italic">Aucune option. Cliquez sur "Ajouter" pour en créer une.</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
                <button
                  onClick={() => { setEditingFiliere(null); setEditFiliereErrors({}); setShowInlineAddOption(false); setEditingOption(null); }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Fermer
                </button>
                <button onClick={handleEditFiliereSubmit} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">
                  Enregistrer la filière
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* Modal ajout option dans une filière */}
        <Modal isOpen={addingOptionFiliereId !== null} onClose={() => setAddingOptionFiliereId(null)} title="Ajouter une option">
          <AddOptionForm
            filiereId={addingOptionFiliereId!}
            onSubmit={handleAddOptionSubmit}
            onCancel={() => setAddingOptionFiliereId(null)}
          />
        </Modal>
      </div>
    </>
  );
}
