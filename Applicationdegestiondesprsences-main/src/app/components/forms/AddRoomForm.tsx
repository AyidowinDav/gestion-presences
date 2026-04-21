import React, { useState } from 'react';

interface AddRoomFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

interface RoomFormData {
  code: string;
  nom: string;
  capacite: string;
  type: string;
  equipements: string;
}

const AddRoomForm: React.FC<AddRoomFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<RoomFormData>({
    code: '',
    nom: '',
    capacite: '',
    type: 'salle_cours',
    equipements: ''
  });
  const [errors, setErrors] = useState<Partial<RoomFormData>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<RoomFormData> = {};

    if (!formData.code.trim()) {
      newErrors.code = 'Le code est obligatoire';
    }

    if (!formData.nom.trim()) {
      newErrors.nom = 'Le nom est obligatoire';
    }

    if (!formData.capacite.trim()) {
      newErrors.capacite = 'La capacité est obligatoire';
    } else if (isNaN(Number(formData.capacite)) || Number(formData.capacite) <= 0) {
      newErrors.capacite = 'La capacité doit être un nombre positif';
    }

    if (!formData.type) {
      newErrors.type = 'Le type est obligatoire';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      onSubmit({
        code: formData.code.trim(),
        nom: formData.nom.trim(),
        capacite: Number(formData.capacite),
        type: formData.type,
        equipements: formData.equipements.trim()
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name as keyof RoomFormData]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">
            Code *
          </label>
          <input
            type="text"
            id="code"
            name="code"
            value={formData.code}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.code ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ex: S101"
          />
          {errors.code && (
            <p className="mt-1 text-sm text-red-600">{errors.code}</p>
          )}
        </div>

        <div>
          <label htmlFor="nom" className="block text-sm font-medium text-gray-700 mb-1">
            Nom *
          </label>
          <input
            type="text"
            id="nom"
            name="nom"
            value={formData.nom}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.nom ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ex: Salle 101"
          />
          {errors.nom && (
            <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="capacite" className="block text-sm font-medium text-gray-700 mb-1">
            Capacité *
          </label>
          <input
            type="number"
            id="capacite"
            name="capacite"
            value={formData.capacite}
            onChange={handleChange}
            min="1"
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.capacite ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ex: 30"
          />
          {errors.capacite && (
            <p className="mt-1 text-sm text-red-600">{errors.capacite}</p>
          )}
        </div>

        <div>
          <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
            Type *
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.type ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Sélectionner un type</option>
            <option value="salle_cours">Salle de cours</option>
            <option value="amphi">Amphithéâtre</option>
            <option value="labo">Laboratoire</option>
            <option value="bureau">Bureau</option>
            <option value="salle_reunion">Salle de réunion</option>
            <option value="bibliotheque">Bibliothèque</option>
            <option value="autre">Autre</option>
          </select>
          {errors.type && (
            <p className="mt-1 text-sm text-red-600">{errors.type}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="equipements" className="block text-sm font-medium text-gray-700 mb-1">
          Équipements
        </label>
        <textarea
          id="equipements"
          name="equipements"
          value={formData.equipements}
          onChange={handleChange}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Ex: Projecteur, Tableau blanc, Climatisation..."
        />
        <p className="mt-1 text-sm text-gray-500">
          Séparez les équipements par des virgules
        </p>
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Ajouter la salle
        </button>
      </div>
    </form>
  );
};

export default AddRoomForm;
