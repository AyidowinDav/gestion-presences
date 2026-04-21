import React, { useState, useEffect } from 'react';

interface AddCourseFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  filieres?: any[];
  options?: any[];
  teachers?: any[];
}

interface CourseFormData {
  code: string;
  intitule: string;
  description: string;
  credits: string;
  heures: string;
  semestre: string;
  niveau: string;
  filiere_id: string;
  option_id: string;
  enseignant_id: string;
}

const AddCourseForm: React.FC<AddCourseFormProps> = ({ 
  onSubmit, 
  onCancel, 
  filieres = [], 
  options = [], 
  teachers = [] 
}) => {
  const [formData, setFormData] = useState<CourseFormData>({
    code: '',
    intitule: '',
    description: '',
    credits: '3',
    heures: '24',
    semestre: '1',
    niveau: 'L1',
    filiere_id: '',
    option_id: '',
    enseignant_id: ''
  });
  const [errors, setErrors] = useState<Partial<CourseFormData>>({});
  const [filteredOptions, setFilteredOptions] = useState<any[]>([]);

  useEffect(() => {
    if (formData.filiere_id) {
      const filtered = options.filter((option: any) => 
        option.filiere_id === Number(formData.filiere_id)
      );
      setFilteredOptions(filtered);
    } else {
      setFilteredOptions([]);
    }
  }, [formData.filiere_id, options]);

  const validateForm = (): boolean => {
    const newErrors: Partial<CourseFormData> = {};

    if (!formData.code.trim()) {
      newErrors.code = 'Le code est obligatoire';
    }

    if (!formData.intitule.trim()) {
      newErrors.intitule = 'L\'intitulé est obligatoire';
    }

    if (!formData.filiere_id) {
      newErrors.filiere_id = 'La filière est obligatoire';
    }

    if (!formData.niveau) {
      newErrors.niveau = 'Le niveau est obligatoire';
    }

    if (!formData.credits.trim()) {
      newErrors.credits = 'Les crédits sont obligatoires';
    } else if (isNaN(Number(formData.credits)) || Number(formData.credits) <= 0) {
      newErrors.credits = 'Les crédits doivent être un nombre positif';
    }

    if (!formData.heures.trim()) {
      newErrors.heures = 'Le nombre d\'heures est obligatoire';
    } else if (isNaN(Number(formData.heures)) || Number(formData.heures) <= 0) {
      newErrors.heures = 'Le nombre d\'heures doit être un nombre positif';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      onSubmit({
        code: formData.code.trim(),
        intitule: formData.intitule.trim(),
        description: formData.description.trim(),
        credits: Number(formData.credits),
        heures: Number(formData.heures),
        semestre: formData.semestre,
        niveau: formData.niveau,
        filiere_id: Number(formData.filiere_id),
        option_id: formData.option_id ? Number(formData.option_id) : null,
        enseignant_id: formData.enseignant_id ? Number(formData.enseignant_id) : null
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name as keyof CourseFormData]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }

    // Reset option when filiere changes
    if (name === 'filiere_id') {
      setFormData(prev => ({ ...prev, option_id: '' }));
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
            placeholder="Ex: INF101"
          />
          {errors.code && (
            <p className="mt-1 text-sm text-red-600">{errors.code}</p>
          )}
        </div>

        <div>
          <label htmlFor="intitule" className="block text-sm font-medium text-gray-700 mb-1">
            Intitulé *
          </label>
          <input
            type="text"
            id="intitule"
            name="intitule"
            value={formData.intitule}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.intitule ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ex: Introduction à l'informatique"
          />
          {errors.intitule && (
            <p className="mt-1 text-sm text-red-600">{errors.intitule}</p>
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
          placeholder="Description détaillée du cours..."
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label htmlFor="credits" className="block text-sm font-medium text-gray-700 mb-1">
            Crédits *
          </label>
          <input
            type="number"
            id="credits"
            name="credits"
            value={formData.credits}
            onChange={handleChange}
            min="1"
            max="10"
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.credits ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ex: 3"
          />
          {errors.credits && (
            <p className="mt-1 text-sm text-red-600">{errors.credits}</p>
          )}
        </div>

        <div>
          <label htmlFor="heures" className="block text-sm font-medium text-gray-700 mb-1">
            Heures *
          </label>
          <input
            type="number"
            id="heures"
            name="heures"
            value={formData.heures}
            onChange={handleChange}
            min="1"
            max="200"
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.heures ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Ex: 24"
          />
          {errors.heures && (
            <p className="mt-1 text-sm text-red-600">{errors.heures}</p>
          )}
        </div>

        <div>
          <label htmlFor="semestre" className="block text-sm font-medium text-gray-700 mb-1">
            Semestre
          </label>
          <select
            id="semestre"
            name="semestre"
            value={formData.semestre}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="1">Semestre 1</option>
            <option value="2">Semestre 2</option>
            <option value="3">Semestre 3</option>
            <option value="4">Semestre 4</option>
            <option value="5">Semestre 5</option>
            <option value="6">Semestre 6</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="filiere_id" className="block text-sm font-medium text-gray-700 mb-1">
            Filière *
          </label>
          <select
            id="filiere_id"
            name="filiere_id"
            value={formData.filiere_id}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.filiere_id ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Sélectionner une filière</option>
            {filieres.map((filiere: any) => (
              <option key={filiere.id} value={filiere.id}>
                {filiere.code} - {filiere.nom}
              </option>
            ))}
          </select>
          {errors.filiere_id && (
            <p className="mt-1 text-sm text-red-600">{errors.filiere_id}</p>
          )}
        </div>

        <div>
          <label htmlFor="option_id" className="block text-sm font-medium text-gray-700 mb-1">
            Option
          </label>
          <select
            id="option_id"
            name="option_id"
            value={formData.option_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={!formData.filiere_id}
          >
            <option value="">Sélectionner une option (optionnel)</option>
            {filteredOptions.map((option: any) => (
              <option key={option.id} value={option.id}>
                {option.code} - {option.nom}
              </option>
            ))}
          </select>
          {!formData.filiere_id && (
            <p className="mt-1 text-sm text-gray-500">
              Sélectionnez d'abord une filière
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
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
          </select>
          {errors.niveau && (
            <p className="mt-1 text-sm text-red-600">{errors.niveau}</p>
          )}
        </div>

        <div>
          <label htmlFor="enseignant_id" className="block text-sm font-medium text-gray-700 mb-1">
            Enseignant
          </label>
          <select
            id="enseignant_id"
            name="enseignant_id"
            value={formData.enseignant_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Sélectionner un enseignant (optionnel)</option>
            {teachers.map((teacher: any) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.prenom} {teacher.nom} - {teacher.grade}
              </option>
            ))}
          </select>
        </div>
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
          Ajouter le cours
        </button>
      </div>
    </form>
  );
};

export default AddCourseForm;
