import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface Salle {
  id: number;
  nom: string;
  capacite: number;
}

interface CentreLite {
  id: number;
  nom: string;
}

interface AddRoomFormProps {
  onSubmit: (data: { nom: string; capacite: number; centre_id?: number | null }) => void;
  onCancel: () => void;
  existingRooms?: Salle[];
  centres?: CentreLite[];
}

interface RoomFormData {
  nom: string;
  capacite: string;
  centre_id: string;
}

const AddRoomForm: React.FC<AddRoomFormProps> = ({ onSubmit, onCancel, existingRooms = [], centres = [] }) => {
  const [formData, setFormData] = useState<RoomFormData>({ nom: '', capacite: '', centre_id: '' });
  const [errors, setErrors] = useState<{ nom?: string; capacite?: string }>({});

  const validateForm = (): boolean => {
    const newErrors: { nom?: string; capacite?: string } = {};
    const nomTrimmed = formData.nom.trim();

    if (!nomTrimmed) {
      newErrors.nom = 'Le nom est obligatoire';
    } else {
      const duplicate = existingRooms.find(
        r => r.nom.trim().toLowerCase() === nomTrimmed.toLowerCase()
      );
      if (duplicate) {
        newErrors.nom = `Une salle nommée "${duplicate.nom}" existe déjà`;
      }
    }

    if (!formData.capacite.trim()) {
      newErrors.capacite = 'La capacité est obligatoire';
    } else if (isNaN(Number(formData.capacite)) || Number(formData.capacite) <= 0) {
      newErrors.capacite = 'La capacité doit être un nombre positif';
    } else if (Number(formData.capacite) > 500) {
      newErrors.capacite = 'La capacité ne peut pas dépasser 500 places';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit({
        nom: formData.nom.trim(),
        capacite: Number(formData.capacite),
        centre_id: formData.centre_id ? Number(formData.centre_id) : null,
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="nom" className="block text-sm font-medium text-gray-700 mb-1">
          Nom <span className="text-slate-500">*</span>
        </label>
        <input
          type="text"
          id="nom"
          name="nom"
          value={formData.nom}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none ${
            errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
          }`}
          placeholder="Ex: Salle 101"
        />
        {errors.nom && (
          <div className="flex items-center mt-1 text-slate-700 text-sm">
            <AlertCircle className="w-4 h-4 mr-1 flex-shrink-0" />
            {errors.nom}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="capacite" className="block text-sm font-medium text-gray-700 mb-1">
          Capacité <span className="text-slate-500">*</span>
        </label>
        <input
          type="number"
          id="capacite"
          name="capacite"
          value={formData.capacite}
          onChange={handleChange}
          min="1"
          max="500"
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none ${
            errors.capacite ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
          }`}
          placeholder="Ex: 30"
        />
        {errors.capacite && (
          <div className="flex items-center mt-1 text-slate-700 text-sm">
            <AlertCircle className="w-4 h-4 mr-1 flex-shrink-0" />
            {errors.capacite}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="centre_id" className="block text-sm font-medium text-gray-700 mb-1">
          Centre
        </label>
        <select
          id="centre_id"
          name="centre_id"
          value={formData.centre_id}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none"
        >
          <option value="">— Aucun —</option>
          {centres.map((c) => (
            <option key={c.id} value={c.id}>{c.nom}</option>
          ))}
        </select>
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          Ajouter la salle
        </button>
      </div>
    </form>
  );
};

export default AddRoomForm;
