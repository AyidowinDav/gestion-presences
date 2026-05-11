import { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';

interface EditFiliereFormProps {
  filiereId: number;
  initialFiliere: { nom: string; code: string };
  initialOptions: { id: number; nom: string; code: string }[];
  onSubmit: (data: {
    filiere: { nom: string; code: string };
    optionsToAdd: { nom: string; code: string }[];
    optionsToDelete: number[];
  }) => void;
  onCancel: () => void;
}

export default function EditFiliereForm({ initialFiliere, initialOptions, onSubmit, onCancel }: EditFiliereFormProps) {
  const [filiereData, setFiliereData] = useState({ nom: initialFiliere.nom, code: initialFiliere.code });
  const [optionsToDelete, setOptionsToDelete] = useState<number[]>([]);
  const [newOptions, setNewOptions] = useState<{ id: number; nom: string; code: string }[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const remainingOptions = initialOptions.filter(o => !optionsToDelete.includes(o.id));

  const handleFiliereChange = (field: 'nom' | 'code', value: string) => {
    setFiliereData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleNewOptionChange = (index: number, field: 'nom' | 'code', value: string) => {
    setNewOptions(prev => prev.map((o, i) => i === index ? { ...o, [field]: value } : o));
    const key = `new_option_${index}_${field}`;
    if (errors[key]) setErrors(prev => { const e = { ...prev }; delete e[key]; return e; });
  };

  const addNewOption = () => {
    setNewOptions(prev => [...prev, { id: Date.now(), nom: '', code: '' }]);
  };

  const removeNewOption = (index: number) => {
    setNewOptions(prev => prev.filter((_, i) => i !== index));
  };

  const markForDeletion = (id: number) => {
    setOptionsToDelete(prev => [...prev, id]);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!filiereData.nom.trim()) newErrors.nom = 'Le nom de la filière est requis';
    if (!filiereData.code.trim()) newErrors.code = 'Le code de la filière est requis';

    const totalOptions = remainingOptions.length + newOptions.length;
    if (totalOptions === 0) newErrors.options = 'Au moins une option est requise';

    newOptions.forEach((option, index) => {
      if (!option.nom.trim()) newErrors[`new_option_${index}_nom`] = 'Le nom est requis';
      if (!option.code.trim()) newErrors[`new_option_${index}_code`] = 'Le code est requis';
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    onSubmit({
      filiere: { nom: filiereData.nom.trim(), code: filiereData.code.trim().toUpperCase() },
      optionsToAdd: newOptions
        .filter(o => o.nom.trim() && o.code.trim())
        .map(o => ({ nom: o.nom.trim(), code: o.code.trim().toUpperCase() })),
      optionsToDelete,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Section Filière */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Filière</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de la filière <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={filiereData.nom}
              onChange={(e) => handleFiliereChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${errors.nom ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
              placeholder="Ex: Informatique"
            />
            {errors.nom && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.nom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Code de la filière <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={filiereData.code}
              onChange={(e) => handleFiliereChange('code', e.target.value.toUpperCase())}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none uppercase ${errors.code ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
              placeholder="Ex: INFO"
              maxLength={10}
            />
            {errors.code && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.code}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section Options */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Options</h3>
          <button
            type="button"
            onClick={addNewOption}
            className="flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-1" />
            Ajouter une option
          </button>
        </div>

        {errors.options && (
          <div className="flex items-center mb-3 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 mr-1" />{errors.options}
          </div>
        )}

        <div className="space-y-4">
          {/* Options existantes */}
          {remainingOptions.map((option) => (
            <div key={option.id} className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium text-gray-900">{option.nom}</span>
                  <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{option.code}</span>
                  <span className="ml-2 text-xs text-green-600">existante</span>
                </div>
                <button
                  type="button"
                  onClick={() => markForDeletion(option.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Supprimer cette option"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {/* Nouvelles options à ajouter */}
          {newOptions.map((option, index) => (
            <div key={option.id} className="bg-white p-4 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900 text-sm">Nouvelle option {index + 1}</h4>
                <button
                  type="button"
                  onClick={() => removeNewOption(index)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={option.nom}
                    onChange={(e) => handleNewOptionChange(index, 'nom', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${errors[`new_option_${index}_nom`] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                    placeholder="Ex: Développement Web"
                  />
                  {errors[`new_option_${index}_nom`] && (
                    <div className="flex items-center mt-1 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4 mr-1" />{errors[`new_option_${index}_nom`]}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={option.code}
                    onChange={(e) => handleNewOptionChange(index, 'code', e.target.value.toUpperCase())}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none uppercase ${errors[`new_option_${index}_code`] ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
                    placeholder="Ex: DW"
                    maxLength={10}
                  />
                  {errors[`new_option_${index}_code`] && (
                    <div className="flex items-center mt-1 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4 mr-1" />{errors[`new_option_${index}_code`]}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {remainingOptions.length === 0 && newOptions.length === 0 && (
            <div className="text-center py-6 text-gray-500 text-sm">
              Aucune option. Cliquez sur "Ajouter une option" pour en créer une.
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="px-6 py-2.5 text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
        >
          Enregistrer les modifications
        </button>
      </div>
    </form>
  );
}
