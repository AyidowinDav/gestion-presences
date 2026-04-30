import React, { useState } from 'react';

interface AddRoomFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

interface RoomFormData {
  nom: string;
  capacite: string;
}

const AddRoomForm: React.FC<AddRoomFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<RoomFormData>({
    nom: '',
    capacite: ''
  });
  const [errors, setErrors] = useState<{ nom?: string; capacite?: string }>({});


  const validateForm = (): boolean => {
    const newErrors: { nom?: string; capacite?: string } = {};

    if (!formData.nom.trim()) {
      newErrors.nom = 'Le nom est obligatoire';
    }

    if (!formData.capacite.trim()) {
      newErrors.capacite = 'La capacité est obligatoire';
    } else if (isNaN(Number(formData.capacite)) || Number(formData.capacite) <= 0) {
      newErrors.capacite = 'La capacité doit être un nombre positif';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      onSubmit({
        nom: formData.nom.trim(),
        capacite: Number(formData.capacite)
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name as keyof RoomFormData]: value }));

    // Clear error when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Ex: Salle 101"
        />
        {errors.nom && (
          <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
        )}
      </div>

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
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Ex: 30"
        />
        {errors.capacite && (
          <p className="mt-1 text-sm text-red-600">{errors.capacite}</p>
        )}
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
