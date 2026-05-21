import { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';

interface AddFiliereOptionFormProps {
  onSubmit: (data: { option: { nom: string; code: string }; filieres: { nom: string; code: string }[] }) => void;
  onCancel: () => void;
}

export default function AddFiliereOptionForm({ onSubmit, onCancel }: AddFiliereOptionFormProps) {
  const [optionData, setOptionData] = useState({ nom: '', code: '' });
  const [filieres, setFilieres] = useState<{ id: number; nom: string; code: string }[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleOptionChange = (field: 'nom' | 'code', value: string) => {
    setOptionData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleFiliereChange = (index: number, field: 'nom' | 'code', value: string) => {
    setFilieres(prev => prev.map((f, i) => i === index ? { ...f, [field]: value } : f));
    const key = `filiere_${index}_${field}`;
    if (errors[key]) setErrors(prev => { const e = { ...prev }; delete e[key]; return e; });
  };

  const addFiliere = () => {
    setFilieres(prev => [...prev, { id: Date.now(), nom: '', code: '' }]);
  };

  const removeFiliere = (index: number) => {
    setFilieres(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!optionData.nom.trim()) newErrors.nom = 'Le nom de l\'option est requis';
    if (!optionData.code.trim()) newErrors.code = 'Le code de l\'option est requis';

    filieres.forEach((f, index) => {
      if (!f.nom.trim()) newErrors[`filiere_${index}_nom`] = 'Le nom est requis';
      if (!f.code.trim()) newErrors[`filiere_${index}_code`] = 'Le code est requis';
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSubmit({
      option: { nom: optionData.nom.trim(), code: optionData.code.trim().toUpperCase() },
      filieres: filieres
        .filter(f => f.nom.trim() && f.code.trim())
        .map(f => ({ nom: f.nom.trim(), code: f.code.trim().toUpperCase() })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Section Option */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Option</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Nom de l'option <span className="text-slate-500">*</span></label>
            <input
              type="text"
              value={optionData.nom}
              onChange={(e) => handleOptionChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Ex: Informatique"
            />
            {errors.nom && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors.nom}</div>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Code <span className="text-slate-500">*</span></label>
            <input
              type="text"
              value={optionData.code}
              onChange={(e) => handleOptionChange('code', e.target.value.toUpperCase())}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${errors.code ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Ex: INFO"
              maxLength={15}
            />
            {errors.code && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors.code}</div>}
          </div>
        </div>
      </div>

      {/* Section Filières */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Filières <span className="text-sm font-normal text-gray-500">(optionnel)</span></h3>
          <button type="button" onClick={addFiliere} className="flex items-center px-3 py-1.5 text-sm bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-colors">
            <Plus className="w-4 h-4 mr-1" />
            Ajouter une filière
          </button>
        </div>

        {filieres.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-sm">
            Aucune filière. Cliquez sur "Ajouter une filière" pour en créer.
          </div>
        ) : (
          <div className="space-y-4">
            {filieres.map((filiere, index) => (
              <div key={filiere.id} className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900 text-sm">Filière {index + 1}</h4>
                  <button type="button" onClick={() => removeFiliere(index)} className="p-2 text-slate-700 hover:bg-gray-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={filiere.nom}
                      onChange={(e) => handleFiliereChange(index, 'nom', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors[`filiere_${index}_nom`] ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
                      placeholder="Ex: Système Informatique et Logiciel"
                    />
                    {errors[`filiere_${index}_nom`] && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors[`filiere_${index}_nom`]}</div>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code <span className="text-slate-500">*</span></label>
                    <input
                      type="text"
                      value={filiere.code}
                      onChange={(e) => handleFiliereChange(index, 'code', e.target.value.toUpperCase())}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${errors[`filiere_${index}_code`] ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
                      placeholder="Ex: SIL"
                      maxLength={15}
                    />
                    {errors[`filiere_${index}_code`] && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors[`filiere_${index}_code`]}</div>}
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



