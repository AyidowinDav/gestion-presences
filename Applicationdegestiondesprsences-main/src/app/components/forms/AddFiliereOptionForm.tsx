import { useState } from 'react';
import { X, AlertCircle, Plus, Trash2 } from 'lucide-react';

interface Filiere {
  id: number;
  nom: string;
  code: string;
}

interface Option {
  id: number;
  nom: string;
  code: string;
  filiere_id: number;
}

interface AddFiliereOptionFormProps {
  onSubmit: (data: { filiere: { nom: string; code: string }; options: { nom: string; code: string }[] }) => void;
  onCancel: () => void;
  initialData?: {
    filiere?: { nom: string; code: string };
    options?: { nom: string; code: string }[];
  };
}

export default function AddFiliereOptionForm({ onSubmit, onCancel, initialData }: AddFiliereOptionFormProps) {
  const [formData, setFormData] = useState({
    filiere: initialData?.filiere || { nom: '', code: '' },
    options: initialData?.options || []
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleFiliereChange = (field: keyof Filiere, value: string) => {
    setFormData(prev => ({
      ...prev,
      filiere: {
        ...prev.filiere,
        [field]: value
      }
    }));

    // Effacer l'erreur pour ce champ
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleOptionChange = (index: number, field: keyof Option, value: string) => {
    setFormData(prev => ({
      ...prev,
      options: prev.options.map((option, i) =>
        i === index ? { ...option, [field]: value } : option
      )
    }));

    // Effacer l'erreur pour ce champ
    if (errors[`option_${index}_${field}`]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[`option_${index}_${field}`];
        return newErrors;
      });
    }
  };

  const addOption = () => {
    setFormData(prev => ({
      ...prev,
      options: [...prev.options, {
        id: Date.now(), // ID temporaire
        nom: '',
        code: '',
        filiere_id: 0
      }]
    }));
  };

  const removeOption = (index: number) => {
    setFormData(prev => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index)
    }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validation filière
    if (!formData.filiere.nom.trim()) {
      newErrors.filiere_nom = 'Le nom de la filière est requis';
    }
    if (!formData.filiere.code.trim()) {
      newErrors.filiere_code = 'Le code de la filière est requis';
    }

    // Au moins une option obligatoire
    if (formData.options.length === 0) {
      newErrors.options = 'Vous devez ajouter au moins une option pour cette filière';
    }

    // Validation options
    formData.options.forEach((option, index) => {
      if (!option.nom.trim()) {
        newErrors[`option_${index}_nom`] = 'Le nom de l\'option est requis';
      }
      if (!option.code.trim()) {
        newErrors[`option_${index}_code`] = 'Le code de l\'option est requis';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    // Préparer les données pour l'API
    const submitData = {
      filiere: {
        nom: formData.filiere.nom.trim(),
        code: formData.filiere.code.trim().toUpperCase()
      },
      options: formData.options
        .filter(option => option.nom.trim() && option.code.trim())
        .map(option => ({
          nom: option.nom.trim(),
          code: option.code.trim().toUpperCase()
        }))
    };

    onSubmit(submitData);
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
              value={formData.filiere.nom}
              onChange={(e) => handleFiliereChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${errors.filiere_nom
                ? 'border-red-500 bg-red-50'
                : 'border-gray-300'
                }`}
              placeholder="Ex: Informatique"
            />
            {errors.filiere_nom && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.filiere_nom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Code de la filière <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.filiere.code}
              onChange={(e) => handleFiliereChange('code', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none uppercase ${errors.filiere_code
                ? 'border-red-500 bg-red-50'
                : 'border-gray-300'
                }`}
              placeholder="Ex: INFO"
              maxLength={10}
            />
            {errors.filiere_code && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.filiere_code}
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
            onClick={addOption}
            className="flex items-center px-3 py-1.5 text-sm bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-1" />
            Ajouter une option
          </button>
        </div>

        {formData.options.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>Aucune option ajoutée</p>
            <p className="text-sm mt-1">Cliquez sur "Ajouter une option" pour commencer</p>
            {errors.options && (
              <div className="flex items-center justify-center mt-3 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.options}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {formData.options.map((option, index) => (
              <div key={option.id} className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">Option {index + 1}</h4>
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom de l'option <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={option.nom}
                      onChange={(e) => handleOptionChange(index, 'nom', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${errors[`option_${index}_nom`]
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-300'
                        }`}
                      placeholder="Ex: Développement Web"
                    />
                    {errors[`option_${index}_nom`] && (
                      <div className="flex items-center mt-1 text-red-600 text-sm">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors[`option_${index}_nom`]}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Code de l'option <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={option.code}
                      onChange={(e) => handleOptionChange(index, 'code', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none uppercase ${errors[`option_${index}_code`]
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-300'
                        }`}
                      placeholder="Ex: DW"
                      maxLength={10}
                    />
                    {errors[`option_${index}_code`] && (
                      <div className="flex items-center mt-1 text-red-600 text-sm">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors[`option_${index}_code`]}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Boutons d'action */}
      <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="px-6 py-2.5 text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors shadow-lg shadow-blue-500/30"
        >
          Enregistrer
        </button>
      </div>
    </form>
  );
}
