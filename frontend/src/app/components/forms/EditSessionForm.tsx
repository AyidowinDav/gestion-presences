import { useState } from 'react';
import { AlertCircle, Calendar } from 'lucide-react';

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
  initialSession?: any;
  courses: Cours[];
  rooms: Salle[];
  options?: any[];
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

export default function EditSessionForm({ sessionId: _sessionId, initialSession, courses, rooms, options = [], onSubmit, onCancel }: EditSessionFormProps) {
  const [formData, setFormData] = useState<Partial<Seance>>(() => {
    if (initialSession) {
      return {
        cours: initialSession.cours,
        salle: initialSession.salle,
        date: initialSession.date || '',
        heureDebut: initialSession.heureDebut || '',
        heureFin: initialSession.heureFin || '',
        type: initialSession.type || 'cours',
      };
    }
    return { cours: undefined, salle: undefined, date: '', heureDebut: '', heureFin: '', type: 'cours' };
  });
  // Option propre à la séance (vide = héritée du cours / toutes options)
  const [optionId, setOptionId] = useState<string>(
    initialSession?.option?.id ? String(initialSession.option.id) : ''
  );
  // Cours additionnels participants (séance mutualisée) — exclut le cours principal
  const [additionalCoursIds, setAdditionalCoursIds] = useState<number[]>(() => {
    const principalId = initialSession?.cours?.id;
    const participants = initialSession?.coursParticipants ?? [];
    return participants.map((c: any) => c.id).filter((id: number) => id !== principalId);
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  // Options de la filière du cours sélectionné
  const courseFiliereId = (formData.cours as any)?.filiere?.id;
  const optionsForCourse = options.filter((o: any) =>
    courseFiliereId && (o.filiere_id === courseFiliereId || o.filiere?.id === courseFiliereId)
  );

  // Autres cours pouvant participer (même niveau que le principal, hors lui-même)
  const principalNiveau = (formData.cours as any)?.niveau;
  const principalId = (formData.cours as any)?.id;
  const otherCourses = courses.filter((c: any) =>
    principalId && c.id !== principalId && (!principalNiveau || c.niveau === principalNiveau)
  );
  const isMutualise = additionalCoursIds.length > 0;

  const toggleAdditionalCours = (id: number) => {
    setAdditionalCoursIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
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
        cours_ids: [formData.cours?.id, ...additionalCoursIds].filter(Boolean),
        salle_id: formData.salle?.id,
        option_id: isMutualise ? null : (optionId ? Number(optionId) : null),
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
          <Calendar className="w-5 h-5 mr-2 text-slate-700" />
          Informations générales
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cours <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.cours?.id || ''}
              onChange={(e) => {
                handleChange('cours', courses.find(c => c.id.toString() === e.target.value));
                setOptionId(''); // réinitialiser l'option au changement de cours
                setAdditionalCoursIds([]); // réinitialiser les cours additionnels
              }}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.cours ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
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
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.cours}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type de séance <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.type || ''}
              onChange={(e) => handleChange('type', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.type ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
                }`}
            >
              {typesSeance.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {errors.type && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.type}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Salle <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.salle?.id || ''}
              onChange={(e) => handleChange('salle', rooms.find(r => r.id.toString() === e.target.value))}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.salle ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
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
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.salle}
              </div>
            )}
          </div>

          {!isMutualise && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Option concernée
              </label>
              <select
                value={optionId}
                onChange={(e) => setOptionId(e.target.value)}
                disabled={!formData.cours}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none disabled:bg-gray-100 disabled:text-gray-400"
              >
                <option value="">Toutes les options de la filière</option>
                {optionsForCourse.map((o: any) => (
                  <option key={o.id} value={o.id.toString()}>{o.nom}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date <span className="text-slate-500">*</span>
            </label>
            <input
              type="date"
              value={formData.date || ''}
              onChange={(e) => handleChange('date', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.date ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
                }`}
            />
            {errors.date && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.date}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Heure de début <span className="text-slate-500">*</span>
            </label>
            <input
              type="time"
              value={formData.heureDebut || ''}
              onChange={(e) => handleChange('heureDebut', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.heureDebut ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
                }`}
            />
            {errors.heureDebut && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.heureDebut}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Heure de fin <span className="text-slate-500">*</span>
            </label>
            <input
              type="time"
              value={formData.heureFin || ''}
              onChange={(e) => handleChange('heureFin', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.heureFin ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
                }`}
            />
            {errors.heureFin && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.heureFin}
              </div>
            )}
          </div>
        </div>

        {/* Séance mutualisée : autres cours participants */}
        {formData.cours && otherCourses.length > 0 && (
          <div className="mt-4 bg-white border border-gray-200 rounded-lg p-3">
            <p className="text-sm font-medium text-gray-700 mb-1">
              Autres cours participants <span className="font-normal text-gray-400">(optionnel)</span>
            </p>
            <p className="text-xs text-gray-500 mb-2">
              Cochez d'autres cours si plusieurs options assistent à cette même séance.
            </p>
            <div className="max-h-36 overflow-y-auto space-y-1">
              {otherCourses.map((c: any) => (
                <label key={c.id} className="flex items-center gap-2 text-sm text-gray-700 px-1 py-0.5 hover:bg-gray-50 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={additionalCoursIds.includes(c.id)}
                    onChange={() => toggleAdditionalCours(c.id)}
                    className="rounded border-gray-300"
                  />
                  <span className="truncate">
                    {c.code} — {c.intitule}
                    {c.options?.nom && <span className="text-gray-400"> · {c.options.nom}</span>}
                  </span>
                </label>
              ))}
            </div>
            {isMutualise && (
              <p className="mt-2 text-xs text-slate-600 font-medium">
                Séance mutualisée : {additionalCoursIds.length + 1} cours / options participeront.
              </p>
            )}
          </div>
        )}
      </div>

      {errors.general && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-slate-500 mr-2" />
            <p className="text-slate-700">{errors.general}</p>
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
          className="px-6 py-2.5 text-white bg-slate-700 border border-transparent rounded-lg hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors shadow-lg shadow-green-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Mise à jour...' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}



