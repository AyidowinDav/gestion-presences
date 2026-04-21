import { useState, useEffect } from 'react';
import { AlertCircle, GraduationCap, BookOpen, Users, Target } from 'lucide-react';

interface Filiere {
  id: number;
  nom: string;
  code: string;
  description?: string;
  dateCreation?: string;
  nombreEtudiants?: number;
  nombreOptions?: number;
  responsable?: string;
  emailResponsable?: string;
}

interface Option {
  id: number;
  nom: string;
  code: string;
  description?: string;
  filiere_id: number;
}

interface EditFiliereFormProps {
  filiereId: number;
  onSubmit: (data: Partial<Filiere>) => void;
  onCancel: () => void;
}

export default function EditFiliereForm({ filiereId, onSubmit, onCancel }: EditFiliereFormProps) {
  const [formData, setFormData] = useState<Partial<Filiere>>({
    nom: '',
    code: '',
    description: '',
    responsable: '',
    emailResponsable: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadFiliereData();
  }, [filiereId]);

  const loadFiliereData = async () => {
    try {
      // En production, charger les données depuis l'API
      // Pour l'instant, utiliser des données mockées pour la filière 1
      if (filiereId === 1) {
        const mockFiliere: Partial<Filiere> = {
          nom: 'Informatique',
          code: 'INFO',
          description: 'Formation complète en informatique avec spécialisation en développement logiciel et systèmes d\'information',
          responsable: 'Prof. Jean Dupont',
          emailResponsable: 'jean.dupont@university.fr'
        };
        setFormData(mockFiliere);
      } else if (filiereId === 2) {
        const mockFiliere: Partial<Filiere> = {
          nom: 'Génie Logiciel',
          code: 'GL',
          description: 'Formation spécialisée en génie logiciel avec focus sur la qualité et les méthodes agiles',
          responsable: 'Prof. Marie Martin',
          emailResponsable: 'marie.martin@university.fr'
        };
        setFormData(mockFiliere);
      } else if (filiereId === 3) {
        const mockFiliere: Partial<Filiere> = {
          nom: 'Réseaux et Télécommunications',
          code: 'RT',
          description: 'Formation en réseaux et télécommunications avec focus sur la sécurité et l\'administration système',
          responsable: 'Prof. Pierre Bernard',
          emailResponsable: 'pierre.bernard@university.fr'
        };
        setFormData(mockFiliere);
      }
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données de la filière' });
    }
  };

  const handleChange = (field: keyof Filiere, value: string) => {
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

    if (!formData.nom?.trim()) {
      newErrors.nom = 'Le nom de la filière est requis';
    } else if (formData.nom.trim().length < 3) {
      newErrors.nom = 'Le nom doit contenir au moins 3 caractères';
    }

    if (!formData.code?.trim()) {
      newErrors.code = 'Le code de la filière est requis';
    } else if (!/^[A-Z]{2,4}$/.test(formData.code.trim())) {
      newErrors.code = 'Le code doit contenir 2 à 4 lettres majuscules';
    }

    if (formData.responsable && formData.responsable.trim().length < 3) {
      newErrors.responsable = 'Le nom du responsable doit contenir au moins 3 caractères';
    }

    if (formData.emailResponsable && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.emailResponsable.trim())) {
      newErrors.emailResponsable = 'Veuillez entrer une adresse email valide';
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
        nom: formData.nom?.trim(),
        code: formData.code?.trim().toUpperCase(),
        description: formData.description?.trim() || undefined,
        responsable: formData.responsable?.trim() || undefined,
        emailResponsable: formData.emailResponsable?.trim() || undefined
      };

      await onSubmit(submitData);
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de la mise à jour' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informations générales */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
          Informations générales
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de la filière <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom || ''}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.nom ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: Informatique"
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
              value={formData.code || ''}
              onChange={(e) => handleChange('code', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.code ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: INFO"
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
            value={formData.description || ''}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={4}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none resize-none ${
              errors.description ? 'border-red-500 bg-red-50' : 'border-gray-300'
            }`}
            placeholder="Décrivez la filière, ses objectifs et débouchés..."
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

      {/* Responsable */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Users className="w-5 h-5 mr-2 text-green-600" />
          Responsable de la filière
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom du responsable
            </label>
            <input
              type="text"
              value={formData.responsable || ''}
              onChange={(e) => handleChange('responsable', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.responsable ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: Prof. Jean Dupont"
            />
            {errors.responsable && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.responsable}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email du responsable
            </label>
            <input
              type="email"
              value={formData.emailResponsable || ''}
              onChange={(e) => handleChange('emailResponsable', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.emailResponsable ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="responsable@university.fr"
            />
            {errors.emailResponsable && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.emailResponsable}
              </div>
            )}
          </div>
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
              <GraduationCap className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <div className="font-medium text-gray-900">
                {formData.nom} ({formData.code})
              </div>
              <div className="text-sm text-gray-600">Filière d'études supérieures</div>
            </div>
          </div>

          {formData.responsable && (
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <div className="font-medium text-gray-900">
                  {formData.responsable}
                </div>
                <div className="text-sm text-gray-600">
                  {formData.emailResponsable || 'Email non spécifié'}
                </div>
              </div>
            </div>
          )}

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
          {loading ? 'Mise à jour...' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}
