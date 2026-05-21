import { useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface AddOptionFormProps {
  optionId: number;
  onSubmit: (data: { nom: string; code: string }) => void;
  onCancel: () => void;
}

export default function AddOptionForm({ onSubmit, onCancel }: AddOptionFormProps) {
  const [formData, setFormData] = useState({ nom: '', code: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!formData.code.trim()) newErrors.code = 'Le code est requis';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSubmit({ nom: formData.nom.trim(), code: formData.code.trim().toUpperCase() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Nom de la filière <span className="text-slate-500">*</span>
        </label>
        <input
          type="text"
          value={formData.nom}
          onChange={(e) => handleChange('nom', e.target.value)}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none ${errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
          placeholder="Ex: Système Informatique et Logiciel"
        />
        {errors.nom && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors.nom}</div>}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Code <span className="text-slate-500">*</span>
        </label>
        <input
          type="text"
          value={formData.code}
          onChange={(e) => handleChange('code', e.target.value.toUpperCase())}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 outline-none uppercase ${errors.code ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
          placeholder="Ex: SIL"
          maxLength={15}
        />
        {errors.code && <div className="flex items-center mt-1 text-slate-700 text-sm"><AlertCircle className="w-4 h-4 mr-1" />{errors.code}</div>}
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
        <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800">Ajouter la filière</button>
      </div>
    </form>
  );
}



