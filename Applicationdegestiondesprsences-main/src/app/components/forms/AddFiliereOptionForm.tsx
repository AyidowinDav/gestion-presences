import { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';

interface AddFiliereOptionFormProps {
  onSubmit: (data: { filiere: { nom: string; code: string }; options: { nom: string; code: string }[] }) => void;
  onCancel: () => void;
}

export default function AddFiliereOptionForm({ onSubmit, onCancel }: AddFiliereOptionFormProps) {
  const [filiereData, setFiliereData] = useState({ nom: '', code: '' });
  const [options, setOptions] = useState<{ id: number; nom: string; code: string }[]>([
    { id: Date.now(), nom: '', code: '' },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleFiliereChange = (field: 'nom' | 'code', value: string) => {
    setFiliereData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleOptionChange = (index: number, field: 'nom' | 'code', value: string) => {
    setOptions(prev => prev.map((o, i) => i === index ? { ...o, [field]: value } : o));
    const key = `option_${index}_${field}`;
    if (errors[key]) setErrors(prev => { const e = { ...prev }; delete e[key]; return e; });
  };

  const addOption = () => {
    setOptions(prev => [...prev, { id: Date.now(), nom: '', code: '' }]);
  };

  const removeOption = (index: number) => {
    setOptions(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!filiereData.nom.trim()) newErrors.nom = 'Le nom de la filière est requis';
    if (!filiereData.code.trim()) newErrors.code = 'Le code de la filière est requis';
    if (options.length === 0) newErrors.options_global = 'Au moins une option est requise';

    options.forEach((o, index) => {
      if (!o.nom.trim()) newErrors[`option_${index}_nom`] = 'Le nom est requis';
      if (!o.code.trim()) newErrors[`option_${index}_code`] = 'Le code est requis';
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSubmit({
      filiere: { nom: filiereData.nom.trim(), code: filiereData.code.trim().toUpperCase() },
      options: options
        .filter(o => o.nom.trim() && o.code.trim())
        .map(o => ({ nom: o.nom.trim(), code: o.code.trim().toUpperCase() })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Section Filière */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Filière</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Nom de la filière <span className="text-slate-500">*</span></label>
            <input
              type="text"
              value={filiereData.nom}
              onChange={(e) => handleFiliereChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Ex: Informatique"
            />
            {errors.nom && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors.nom}</div>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Code <span className="text-slate-500">*</span></label>
            <input
              type="text"
              value={filiereData.code}
              onChange={(e) => handleFiliereChange('code', e.target.value.toUpperCase())}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${errors.code ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Ex: INFO"
              maxLength={15}
            />
            {errors.code && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors.code}</div>}
          </div>
        </div>
      </div>

      {/* Section Options */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Options <span className="text-sm font-normal text-red-500">*</span></h3>
          <button type="button" onClick={addOption} className="flex items-center px-3 py-1.5 text-sm bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors">
            <Plus className="w-4 h-4 mr-1" />
            Ajouter une option
          </button>
        </div>

        {errors.options_global && (
          <div className="flex items-center mb-3 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 mr-1" />{errors.options_global}
          </div>
        )}
        {options.length === 0 ? (
          <div className="text-center py-6 text-red-400 text-sm border-2 border-dashed border-red-200 rounded-lg">
            Au moins une option est requise.
          </div>
        ) : (
          <div className="space-y-4">
            {options.map((option, index) => (
              <div key={option.id} className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900 text-sm">Option {index + 1}</h4>
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    disabled={options.length === 1}
                    className="p-2 text-slate-700 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    title={options.length === 1 ? 'Au moins une option requise' : 'Supprimer'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={option.nom}
                      onChange={(e) => handleOptionChange(index, 'nom', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors[`option_${index}_nom`] ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
                      placeholder="Ex: Système Informatique et Logiciel"
                    />
                    {errors[`option_${index}_nom`] && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors[`option_${index}_nom`]}</div>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={option.code}
                      onChange={(e) => handleOptionChange(index, 'code', e.target.value.toUpperCase())}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${errors[`option_${index}_code`] ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
                      placeholder="Ex: SIL"
                      maxLength={15}
                    />
                    {errors[`option_${index}_code`] && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors[`option_${index}_code`]}</div>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
        <button type="button" onClick={onCancel} className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">Annuler</button>
        <button type="submit" className="px-6 py-2.5 text-white bg-slate-900 border border-transparent rounded-lg hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20">Enregistrer</button>
      </div>
    </form>
  );
}
