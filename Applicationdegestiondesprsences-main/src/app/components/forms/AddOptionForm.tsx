import { useState, useEffect } from 'react';
import { AlertCircle, BookOpen, Target, Tag } from 'lucide-react';

interface Filiere {
  id: number;
  nom: string;
  code: string;
}

interface AddOptionFormProps {
  filiereId: number;
  onSubmit: (data: { nom: string; code: string; description?: string; filiere_id: number }) => void;
  onCancel: () => void;
}

export default function AddOptionForm({ filiereId, onSubmit, onCancel }: AddOptionFormProps) {
  const [formData, setFormData] = useState({
    nom: '',
    code: '',
    description: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [filiere, setFiliere] = useState<Filiere | null>(null);

  useEffect(() => {
    loadFiliereInfo();
  }, [filiereId]);

  const loadFiliereInfo = async () => {
    try {
      // En production, charger depuis l'API
      // Pour l'instant, utiliser des données mockées
      const mockFilieres: Filiere[] = [
        { id: 1, nom: 'Informatique', code: 'INFO' },
        { id: 2, nom: 'Génie Logiciel', code: 'GL' },
        { id: 3, nom: 'Réseaux et Télécommunications', code: 'RT' }
      ];
      const foundFiliere = mockFilieres.find(f => f.id === filiereId);
      if (foundFiliere) {
        setFiliere(foundFiliere);
      }
    } catch (err: any) {
      console.error('Erreur lors du chargement de la filière:', err);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Effacer l'erreur pour ce champ
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.nom.trim()) {
      newErrors.nom = 'Le nom de l\'option est requis';
    } else if (formData.nom.trim().length < 3) {
      newErrors.nom = 'Le nom doit contenir au moins 3 caractères';
    }

    if (!formData.code.trim()) {
      newErrors.code = 'Le code de l\'option est requis';
    } else if (!/^[A-Z]{2,4}$/.test(formData.code.trim())) {
      newErrors.code = 'Le code doit contenir 2 à 4 lettres majuscules';
    }

    if (formData.description && formData.description.trim().length > 500) {
      newErrors.description = 'La description ne doit pas dépasser 500 caractères';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      const submitData = {
        nom: formData.nom.trim(),
        code: formData.code.trim().toUpperCase(),
        description: formData.description.trim() || undefined,
        filiere_id: filiereId
      };

      await onSubmit(submitData);
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de la création de l\'option' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Contexte de la filière */}
      {filiere && (
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="font-medium text-gray-900">
                Ajout d'une option à la filière {filiere.nom} ({filiere.code})
              </div>
              <div className="text-sm text-gray-600">
                Cette option sera rattachée à la filière ci-dessus
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Informations générales */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Tag className="w-5 h-5 mr-2 text-green-600" />
          Informations générales
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de l'option <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.nom ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: Développement Web"
            />
            {errors.nom && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.nom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => handleChange('code', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.code ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: DW"
              maxLength={4}
            />
            {errors.code && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.code}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={4}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none resize-none ${
              errors.description ? 'border-red-500 bg-red-50' : 'border-gray-300'
            }`}
            placeholder="Décrivez l'option, ses objectifs et contenu..."
            maxLength={500}
          />
          {errors.description && (
            <div className="flex items-center mt-1 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4 mr-1" />
              {errors.description}
            </div>
          )}
        </div>
      </div>

      {/* Récapitulatif */}
      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Target className="w-5 h-5 mr-2 text-green-600" />
          Récapitulatif
        </h3>
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <Tag className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <div className="font-medium text-gray-900">
                {formData.nom || 'Nom de l\'option'} ({formData.code || 'CODE'})
              </div>
              <div className="text-sm text-gray-600">
                Option de spécialisation
                {filiere && ` dans la filière ${filiere.nom}`}
              </div>
            </div>
          </div>

          {formData.description && (
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mt-1">
                <BookOpen className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-gray-900 mb-1">Description</div>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {formData.description}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Message d'erreur général */}
      {errors.general && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <p className="text-red-700">{errors.general}</p>
          </div>
        </div>
      )}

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
          disabled={loading}
          className="px-6 py-2.5 text-white bg-green-600 border border-transparent rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors shadow-lg shadow-green-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Création...' : 'Créer l\'option'}
        </button>
      </div>
    </form>
  );
}
