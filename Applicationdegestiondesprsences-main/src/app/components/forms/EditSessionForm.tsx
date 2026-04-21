import { useState, useEffect } from 'react';
import { AlertCircle, Calendar, Clock, MapPin, BookOpen, Users } from 'lucide-react';

interface Seance {
  id: number;
  cours: {
    id: number;
    code: string;
    intitule: string;
    niveau: string;
    enseignant?: {
      id: number;
      nom: string;
      prenom: string;
      grade: string;
    };
  };
  salle: {
    id: number;
    nom: string;
    capacite: number;
    etage?: string;
    batiment?: string;
  };
  date: string;
  heure_debut: string;
  heure_fin: string;
  type: string;
  description?: string;
}

interface Cours {
  id: number;
  code: string;
  intitule: string;
  niveau: string;
  enseignant?: {
    id: number;
    nom: string;
    prenom: string;
    grade: string;
  };
}

interface Salle {
  id: number;
  nom: string;
  capacite: number;
  etage?: string;
  batiment?: string;
}

interface EditSessionFormProps {
  sessionId: number;
  courses: Cours[];
  rooms: Salle[];
  onSubmit: (data: Partial<Seance>) => void;
  onCancel: () => void;
}

const typesSeance = [
  { value: 'cours', label: 'Cours Magistral' },
  { value: 'td', label: 'Travaux Dirigés' },
  { value: 'tp', label: 'Travaux Pratiques' }
];

export default function EditSessionForm({ sessionId, courses, rooms, onSubmit, onCancel }: EditSessionFormProps) {
  const [formData, setFormData] = useState<Partial<Seance>>({
    cours: undefined,
    salle: undefined,
    date: '',
    heure_debut: '',
    heure_fin: '',
    type: 'cours',
    description: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSessionData();
  }, [sessionId]);

  const loadSessionData = async () => {
    try {
      // En production, charger les données depuis l'API
      // Pour l'instant, utiliser des données mockées pour la séance 1
      if (sessionId === 1) {
        const mockSession: Partial<Seance> = {
          cours: courses.find(c => c.id === 1),
          salle: rooms.find(r => r.id === 1),
          date: '2024-01-15',
          heure_debut: '08:00',
          heure_fin: '10:00',
          type: 'cours',
          description: 'Introduction aux structures de données linéaires : listes chaînées, piles et files'
        };
        setFormData(mockSession);
      }
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données de la séance' });
    }
  };

  const handleChange = (field: keyof Seance, value: any) => {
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

    if (!formData.cours?.id) {
      newErrors.cours = 'Le cours est requis';
    }
    if (!formData.salle?.id) {
      newErrors.salle = 'La salle est requise';
    }
    if (!formData.date) {
      newErrors.date = 'La date est requise';
    }
    if (!formData.heure_debut) {
      newErrors.heure_debut = 'L\'heure de début est requise';
    }
    if (!formData.heure_fin) {
      newErrors.heure_fin = 'L\'heure de fin est requise';
    }
    if (formData.heure_debut && formData.heure_fin && formData.heure_debut >= formData.heure_fin) {
      newErrors.heure_fin = 'L\'heure de fin doit être après l\'heure de début';
    }
    if (!formData.type) {
      newErrors.type = 'Le type de séance est requis';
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
        cours: formData.cours,
        salle: formData.salle,
        date: formData.date,
        heure_debut: formData.heure_debut,
        heure_fin: formData.heure_fin,
        type: formData.type,
        description: formData.description?.trim() || undefined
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
          <Calendar className="w-5 h-5 mr-2 text-green-600" />
          Informations générales
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cours <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.cours?.id || ''}
              onChange={(e) => handleChange('cours', courses.find(c => c.id.toString() === e.target.value))}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.cours ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            >
              <option value="">Sélectionner un cours</option>
              {courses.map(course => (
                <option key={course.id} value={course.id.toString()}>
                  {course.code} - {course.intitule} ({course.niveau})
                </option>
              ))}
            </select>
            {errors.cours && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.cours}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type de séance <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.type || ''}
              onChange={(e) => handleChange('type', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.type ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            >
              {typesSeance.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {errors.type && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.type}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Salle <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.salle?.id || ''}
              onChange={(e) => handleChange('salle', rooms.find(r => r.id.toString() === e.target.value))}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.salle ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            >
              <option value="">Sélectionner une salle</option>
              {rooms.map(room => (
                <option key={room.id} value={room.id.toString()}>
                  {room.nom} ({room.capacite} places)
                </option>
              ))}
            </select>
            {errors.salle && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.salle}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={formData.date || ''}
              onChange={(e) => handleChange('date', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.date ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            />
            {errors.date && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.date}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Heure de début <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={formData.heure_debut || ''}
              onChange={(e) => handleChange('heure_debut', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.heure_debut ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            />
            {errors.heure_debut && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.heure_debut}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Heure de fin <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={formData.heure_fin || ''}
              onChange={(e) => handleChange('heure_fin', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${
                errors.heure_fin ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            />
            {errors.heure_fin && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.heure_fin}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <BookOpen className="w-5 h-5 mr-2 text-green-600" />
          Description
        </h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description de la séance
          </label>
          <textarea
            value={formData.description || ''}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none border-gray-300 resize-none"
            placeholder="Décrivez le contenu et les objectifs de la séance..."
          />
        </div>
      </div>

      {/* Récapitulatif */}
      {formData.cours && formData.salle && (
        <div className="bg-green-50 p-6 rounded-lg border border-green-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Users className="w-5 h-5 mr-2 text-green-600" />
            Récapitulatif
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <div className="text-sm text-gray-600">Cours</div>
                <div className="font-medium text-gray-900">
                  {formData.cours.code} - {formData.cours.intitule}
                </div>
                <div className="text-sm text-gray-600">{formData.cours.niveau}</div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <MapPin className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <div className="text-sm text-gray-600">Salle</div>
                <div className="font-medium text-gray-900">{formData.salle.nom}</div>
                <div className="text-sm text-gray-600">
                  {formData.salle.capacite} places
                  {formData.salle.etage && ` - ${formData.salle.etage}`}
                  {formData.salle.batiment && ` - ${formData.salle.batiment}`}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-green-200">
            <div className="flex items-center justify-center space-x-6 text-sm">
              <div className="flex items-center">
                <Calendar className="w-4 h-4 mr-1 text-gray-500" />
                <span className="text-gray-600">Date:</span>
                <span className="ml-1 text-gray-900">{formData.date}</span>
              </div>
              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-1 text-gray-500" />
                <span className="text-gray-600">Horaire:</span>
                <span className="ml-1 text-gray-900">{formData.heure_debut} - {formData.heure_fin}</span>
              </div>
              <div className="flex items-center">
                <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                  formData.type === 'cours' ? 'bg-blue-100 text-blue-800' :
                  formData.type === 'td' ? 'bg-green-100 text-green-800' :
                  'bg-orange-100 text-orange-800'
                }`}>
                  {typesSeance.find(t => t.value === formData.type)?.label}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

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
