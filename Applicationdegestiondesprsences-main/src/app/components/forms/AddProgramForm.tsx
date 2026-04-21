import React, { useState } from 'react';

interface AddProgramFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

interface ProgramFormData {
  code: string;
  nom: string;
  description: string;
  departement: string;
  niveau: string;
  duree: string;
}

const AddProgramForm: React.FC<AddProgramFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<ProgramFormData>({
    code: '',
    nom: '',
    description: '',
    departement: '',
    niveau: 'L1',
    duree: '3'
  });
  const [errors, setErrors] = useState<Partial<ProgramFormData>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<ProgramFormData> = {};

    if (!formData.code.trim()) {
      newErrors.code = 'Le code est obligatoire';
    }

    if (!formData.nom.trim()) {
      newErrors.nom = 'Le nom est obligatoire';
    }

    if (!formData.departement.trim()) {
      newErrors.departement = 'Le département est obligatoire';
    }

    if (!formData.niveau) {
      newErrors.niveau = 'Le niveau est obligatoire';
    }

    if (!formData.duree.trim()) {
      newErrors.duree = 'La durée est obligatoire';
    } else if (isNaN(Number(formData.duree)) || Number(formData.duree) <= 0) {
      newErrors.duree = 'La durée doit être un nombre positif';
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
        description: formData.description.trim(),
        departement: formData.departement.trim(),
        niveau: formData.niveau,
        duree: Number(formData.duree)
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name as keyof ProgramFormData]) {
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
            placeholder="Ex: INFO"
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
            placeholder="Ex: Informatique"
          />
          {errors.nom && (
            <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Description détaillée de la filière..."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="departement" className="block text-sm font-medium text-gray-700 mb-1">
            Département *
          </label>
          <input
            type="text"
            id="departement"
            name="departement"
            value={formData.departement}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.departement ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ex: Sciences et Technologies"
          />
          {errors.departement && (
            <p className="mt-1 text-sm text-red-600">{errors.departement}</p>
          )}
        </div>

        <div>
          <label htmlFor="niveau" className="block text-sm font-medium text-gray-700 mb-1">
            Niveau *
          </label>
          <select
            id="niveau"
            name="niveau"
            value={formData.niveau}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.niveau ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Sélectionner un niveau</option>
            <option value="L1">Licence 1</option>
            <option value="L2">Licence 2</option>
            <option value="L3">Licence 3</option>
            <option value="M1">Master 1</option>
            <option value="M2">Master 2</option>
            <option value="D1">Doctorat 1</option>
            <option value="D2">Doctorat 2</option>
            <option value="D3">Doctorat 3</option>
          </select>
          {errors.niveau && (
            <p className="mt-1 text-sm text-red-600">{errors.niveau}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="duree" className="block text-sm font-medium text-gray-700 mb-1">
          Durée (années) *
        </label>
        <input
          type="number"
          id="duree"
          name="duree"
          value={formData.duree}
          onChange={handleChange}
          min="1"
          max="10"
          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.duree ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Ex: 3"
        />
        {errors.duree && (
          <p className="mt-1 text-sm text-red-600">{errors.duree}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Nombre d'années pour compléter la filière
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
          Ajouter la filière
        </button>
      </div>
    </form>
  );
};

export default AddProgramForm;
