import { useState, useEffect } from 'react';
import { AlertCircle, BookOpen, User, Award, Target, Clock, Users } from 'lucide-react';

interface Cours {
  id: number;
  code: string;
  intitule: string;
  niveau: string;
  semestre: number;
  description?: string;
  credits?: number;
  volumeHoraire?: {
    cm: number;
    td: number;
    tp: number;
  };
  enseignant?: {
    id: number;
    nom: string;
    prenom: string;
    grade: string;
  };
  filiere?: {
    id: number;
    nom: string;
    code: string;
  };
  option?: {
    id: number;
    nom: string;
    code: string;
  };
}

interface Filiere {
  id: number;
  nom: string;
  code: string;
}

interface Option {
  id: number;
  nom: string;
  code: string;
  filiere: Filiere;
}

interface Enseignant {
  id: number;
  nom: string;
  prenom: string;
  grade: string;
}

interface EditCourseFormProps {
  courseId: number;
  filieres: Filiere[];
  options: Option[];
  teachers: Enseignant[];
  onSubmit: (data: Partial<Cours>) => void;
  onCancel: () => void;
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
const semestres = [1, 2];

export default function EditCourseForm({ courseId, filieres, options, teachers, onSubmit, onCancel }: EditCourseFormProps) {
  const [formData, setFormData] = useState<Partial<Cours>>({
    code: '',
    intitule: '',
    niveau: '',
    semestre: 1,
    description: '',
    credits: 0,
    volumeHoraire: {
      cm: 0,
      td: 0,
      tp: 0
    },
    enseignant: undefined,
    filiere: undefined,
    option: undefined
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCourseData();
  }, [courseId]);

  const loadCourseData = async () => {
    try {
      // En production, charger les données depuis l'API
      // Pour l'instant, utiliser des données mockées pour le cours 1
      if (courseId === 1) {
        const mockCourse: Partial<Cours> = {
          code: 'INF301',
          intitule: 'Algorithmique et Structures de Données',
          niveau: 'L3',
          semestre: 1,
          description: 'Ce cours couvre les concepts fondamentaux de l\'algorithmique, les structures de données linéaires et non linéaires, ainsi que les techniques d\'analyse de complexité.',
          credits: 6,
          volumeHoraire: {
            cm: 24,
            td: 24,
            tp: 36
          },
          enseignant: teachers.find(t => t.id === 1),
          filiere: filieres.find(f => f.id === 1),
          option: options.find(o => o.id === 1)
        };
        setFormData(mockCourse);
      }
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données du cours' });
    }
  };

  const handleChange = (field: keyof Cours, value: string | number | any) => {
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

  const handleVolumeHoraireChange = (type: 'cm' | 'td' | 'tp', value: number) => {
    setFormData(prev => ({
      ...prev,
      volumeHoraire: {
        ...prev.volumeHoraire!,
        [type]: value
      }
    }));
  };

  const handleFiliereChange = (filiereId: string) => {
    const selectedFiliere = filieres.find(f => f.id.toString() === filiereId);
    setFormData(prev => ({
      ...prev,
      filiere: selectedFiliere,
      option: undefined // Réinitialiser l'option quand la filière change
    }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.code?.trim()) {
      newErrors.code = 'Le code du cours est requis';
    }
    if (!formData.intitule?.trim()) {
      newErrors.intitule = 'L\'intitulé du cours est requis';
    }
    if (!formData.niveau) {
      newErrors.niveau = 'Le niveau est requis';
    }
    if (!formData.semestre || formData.semestre < 1 || formData.semestre > 2) {
      newErrors.semestre = 'Le semestre doit être 1 ou 2';
    }
    if (formData.credits && (formData.credits < 0 || formData.credits > 30)) {
      newErrors.credits = 'Le nombre de crédits doit être entre 0 et 30';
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
        code: formData.code?.trim(),
        intitule: formData.intitule?.trim(),
        niveau: formData.niveau,
        semestre: formData.semestre,
        description: formData.description?.trim() || undefined,
        credits: formData.credits || undefined,
        volumeHoraire: formData.volumeHoraire,
        enseignant: formData.enseignant,
        filiere: formData.filiere,
        option: formData.option
      };

      await onSubmit(submitData);
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de la mise à jour' });
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les options en fonction de la filière sélectionnée
  const filteredOptions = formData.filiere?.id 
    ? options.filter(option => option.filiere.id === formData.filiere.id)
    : [];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informations de base */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <BookOpen className="w-5 h-5 mr-2 text-purple-600" />
          Informations de base
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Code du cours <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.code || ''}
              onChange={(e) => handleChange('code', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none ${
                errors.code ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: INF301"
            />
            {errors.code && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.code}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Intitulé du cours <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.intitule || ''}
              onChange={(e) => handleChange('intitule', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none ${
                errors.intitule ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: Algorithmique et Structures de Données"
            />
            {errors.intitule && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.intitule}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Niveau <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.niveau || ''}
              onChange={(e) => handleChange('niveau', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none ${
                errors.niveau ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            >
              <option value="">Sélectionner un niveau</option>
              {niveaux.map(niveau => (
                <option key={niveau} value={niveau}>
                  {niveau}
                </option>
              ))}
            </select>
            {errors.niveau && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.niveau}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Semestre <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.semestre || ''}
              onChange={(e) => handleChange('semestre', parseInt(e.target.value))}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none ${
                errors.semestre ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            >
              <option value="">Sélectionner un semestre</option>
              {semestres.map(semestre => (
                <option key={semestre} value={semestre}>
                  Semestre {semestre}
                </option>
              ))}
            </select>
            {errors.semestre && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.semestre}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Description et crédits */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Award className="w-5 h-5 mr-2 text-purple-600" />
          Description et crédits
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description du cours
            </label>
            <textarea
              value={formData.description || ''}
              onChange={(e) => handleChange('description', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none border-gray-300 resize-none"
              placeholder="Décrivez le contenu et les objectifs du cours..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Crédits ECTS
            </label>
            <input
              type="number"
              value={formData.credits || ''}
              onChange={(e) => handleChange('credits', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none ${
                errors.credits ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="6"
              min="0"
              max="30"
            />
            {errors.credits && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.credits}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Volume horaire */}
      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Clock className="w-5 h-5 mr-2 text-purple-600" />
          Volume horaire
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cours Magistraux (CM)
            </label>
            <input
              type="number"
              value={formData.volumeHoraire?.cm || ''}
              onChange={(e) => handleVolumeHoraireChange('cm', parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none border-gray-300"
              placeholder="24"
              min="0"
              max="200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Travaux Dirigés (TD)
            </label>
            <input
              type="number"
              value={formData.volumeHoraire?.td || ''}
              onChange={(e) => handleVolumeHoraireChange('td', parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none border-gray-300"
              placeholder="24"
              min="0"
              max="200"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Travaux Pratiques (TP)
            </label>
            <input
              type="number"
              value={formData.volumeHoraire?.tp || ''}
              onChange={(e) => handleVolumeHoraireChange('tp', parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none border-gray-300"
              placeholder="36"
              min="0"
              max="200"
            />
          </div>
        </div>
      </div>

      {/* Programme */}
      <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Target className="w-5 h-5 mr-2 text-purple-600" />
          Programme
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filière
            </label>
            <select
              value={formData.filiere?.id?.toString() || ''}
              onChange={(e) => handleFiliereChange(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none border-gray-300"
            >
              <option value="">Sélectionner une filière</option>
              {filieres.map(filiere => (
                <option key={filiere.id} value={filiere.id.toString()}>
                  {filiere.nom} ({filiere.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Option
            </label>
            <select
              value={formData.option?.id?.toString() || ''}
              onChange={(e) => handleChange('option', options.find(o => o.id.toString() === e.target.value))}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none border-gray-300"
              disabled={!formData.filiere}
            >
              <option value="">Sélectionner une option</option>
              {filteredOptions.map(option => (
                <option key={option.id} value={option.id.toString()}>
                  {option.nom} ({option.code})
                </option>
              ))}
            </select>
            {formData.filiere && filteredOptions.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">Aucune option disponible pour cette filière</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enseignant responsable
            </label>
            <select
              value={formData.enseignant?.id?.toString() || ''}
              onChange={(e) => handleChange('enseignant', teachers.find(t => t.id.toString() === e.target.value))}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none border-gray-300"
            >
              <option value="">Sélectionner un enseignant</option>
              {teachers.map(teacher => (
                <option key={teacher.id} value={teacher.id.toString()}>
                  {teacher.prenom} {teacher.nom} - {teacher.grade}
                </option>
              ))}
            </select>
          </div>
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
          className="px-6 py-2.5 text-white bg-purple-600 border border-transparent rounded-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors shadow-lg shadow-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Mise à jour...' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}
