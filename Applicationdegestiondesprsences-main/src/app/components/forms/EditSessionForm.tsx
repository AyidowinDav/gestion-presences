import { useState, useEffect } from 'react';
import { AlertCircle, Calendar } from 'lucide-react';
import apiService from '../../services/api';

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
  };
  date: string;
  heureDebut: string;
  heureFin: string;
  type: string;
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
  { value: 'tp', label: 'Travaux Pratiques' },
  { value: 'examen', label: 'Examen' },
  { value: 'rattrapage', label: 'Rattrapage' },
  { value: 'seminaire', label: 'Séminaire' },
  { value: 'autre', label: 'Autre' }
];

export default function EditSessionForm({ sessionId, courses, rooms, onSubmit, onCancel }: EditSessionFormProps) {
  const [formData, setFormData] = useState<Partial<Seance>>({
    cours: undefined,
    salle: undefined,
    date: '',
    heureDebut: '',
    heureFin: '',
    type: 'cours'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSessionData();
  }, [sessionId]);

  const loadSessionData = async () => {
    try {
      const seance = await apiService.getSeance(sessionId);
      setFormData({
        cours: seance.cours as any,
        salle: seance.salle as any,
        date: seance.date,
        heureDebut: seance.heureDebut,
        heureFin: seance.heureFin,
        type: seance.type,
      });
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données de la séance' });
    }
  };

  const handleChange = (field: keyof Seance, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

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
    if (!formData.heureDebut) {
      newErrors.heureDebut = 'L\'heure de début est requise';
    }
    if (!formData.heureFin) {
      newErrors.heureFin = 'L\'heure de fin est requise';
    }
    if (formData.heureDebut && formData.heureFin && formData.heureDebut >= formData.heureFin) {
      newErrors.heureFin = 'L\'heure de fin doit être après l\'heure de début';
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
        cours_id: formData.cours?.id,
        salle_id: formData.salle?.id,
        date: formData.date,
        heure_debut: formData.heureDebut,
        heure_fin: formData.heureFin,
        type: formData.type
      };

      onSubmit(submitData);
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de la mise à jour' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.cours ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.type ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.salle ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.date ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              value={formData.heureDebut || ''}
              onChange={(e) => handleChange('heureDebut', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.heureDebut ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
            />
            {errors.heureDebut && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.heureDebut}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Heure de fin <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={formData.heureFin || ''}
              onChange={(e) => handleChange('heureFin', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.heureFin ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
            />
            {errors.heureFin && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.heureFin}
              </div>
            )}
          </div>
        </div>
      </div>

      {errors.general && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <p className="text-red-700">{errors.general}</p>
          </div>
        </div>
      )}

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
