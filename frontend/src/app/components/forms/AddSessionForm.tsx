import React, { useState } from 'react';

interface AddSessionFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  courses?: any[];
  rooms?: any[];
  options?: any[];
  filieres?: any[];
  initialDate?: string;
  initialHeureDebut?: string;
  initialHeureFin?: string;
}

interface SessionFormData {
  filiere_id: string;
  niveau: string;
  cours_id: string;
  salle_id: string;
  option_id: string;
  date: string;
  heure_debut: string;
  heure_fin: string;
  type: string;
}

const AddSessionForm: React.FC<AddSessionFormProps> = ({
  onSubmit,
  onCancel,
  courses = [],
  rooms = [],
  options = [],
  filieres = [],
  initialDate,
  initialHeureDebut,
  initialHeureFin,
}) => {
  const [formData, setFormData] = useState<SessionFormData>({
    filiere_id: '',
    niveau: '',
    cours_id: '',
    salle_id: '',
    option_id: '',
    date: initialDate || new Date().toISOString().split('T')[0],
    heure_debut: initialHeureDebut || '',
    heure_fin: initialHeureFin || '',
    type: 'cours'
  });
  const [errors, setErrors] = useState<Partial<SessionFormData>>({});
  // Cours additionnels participants (séance mutualisée)
  const [additionalCoursIds, setAdditionalCoursIds] = useState<number[]>([]);

  // Niveaux disponibles (déduits du catalogue de cours)
  const niveaux = Array.from(new Set(courses.map((c: any) => c.niveau).filter(Boolean))).sort();

  // Options de la filière choisie
  const optionsForFiliere = options.filter(o =>
    !formData.filiere_id ||
    o.filiere_id === Number(formData.filiere_id) ||
    o.filiere?.id === Number(formData.filiere_id)
  );

  // Cours filtrés : seuls ceux de la filière + option + niveau choisis s'affichent
  const filteredCourses = courses.filter((c: any) => {
    const fOk = !formData.filiere_id || (c.filieres || []).some((f: any) => f.id === Number(formData.filiere_id));
    const nOk = !formData.niveau || c.niveau === formData.niveau;
    const oOk = !formData.option_id || (c.options || []).some((o: any) => o.id === Number(formData.option_id));
    return fOk && nOk && oOk;
  });

  // Cours sélectionné
  const selectedCourse = courses.find(c => c.id === Number(formData.cours_id));

  // Autres cours pouvant participer (même filière + même niveau, hors lui-même)
  const otherCourses = filteredCourses.filter(c =>
    selectedCourse && c.id !== selectedCourse.id
  );
  const isMutualise = additionalCoursIds.length > 0;

  const toggleAdditionalCours = (id: number) => {
    setAdditionalCoursIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<SessionFormData> = {};

    if (!formData.cours_id) {
      newErrors.cours_id = 'Le cours est obligatoire';
    }

    if (!formData.salle_id) {
      newErrors.salle_id = 'La salle est obligatoire';
    }

    if (!formData.date) {
      newErrors.date = 'La date est obligatoire';
    }

    if (!formData.heure_debut) {
      newErrors.heure_debut = 'L\'heure de début est obligatoire';
    }

    if (!formData.heure_fin) {
      newErrors.heure_fin = 'L\'heure de fin est obligatoire';
    }

    if (formData.heure_debut && formData.heure_fin) {
      const start = new Date(`2000-01-01T${formData.heure_debut}`);
      const end = new Date(`2000-01-01T${formData.heure_fin}`);

      if (start >= end) {
        newErrors.heure_fin = 'L\'heure de fin doit être après l\'heure de début';
      }
    }

    if (!formData.type) {
      newErrors.type = 'Le type est obligatoire';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      const coursIds = [Number(formData.cours_id), ...additionalCoursIds];
      onSubmit({
        cours_ids: coursIds,
        salle_id: Number(formData.salle_id),
        // L'option override ne s'applique que pour une séance à un seul cours
        option_id: isMutualise ? null : (formData.option_id ? Number(formData.option_id) : null),
        date: formData.date,
        heure_debut: formData.heure_debut,
        heure_fin: formData.heure_fin,
        type: formData.type
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    // Filière / niveau / option : réinitialisent le cours choisi en cascade
    if (name === 'filiere_id') {
      setFormData(prev => ({ ...prev, filiere_id: value, option_id: '', cours_id: '' }));
      setAdditionalCoursIds([]);
    } else if (name === 'niveau' || name === 'option_id') {
      setFormData(prev => ({ ...prev, [name]: value, cours_id: '' }));
      setAdditionalCoursIds([]);
    } else if (name === 'cours_id') {
      setFormData(prev => ({ ...prev, cours_id: value }));
      setAdditionalCoursIds([]);
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    if (errors[name as keyof SessionFormData]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const getCourseInfo = (courseId: string) => {
    const course = courses.find(c => c.id === Number(courseId));
    if (!course) return '';
    return `${course.code} - ${course.intitule} (${course.niveau})`;
  };

  const getRoomInfo = (roomId: string) => {
    const room = rooms.find(r => r.id === Number(roomId));
    if (!room) return '';
    return `${room.nom} (Capacité: ${room.capacite})`;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Sélection en cascade : filière → niveau → option → cours */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label htmlFor="filiere_id" className="block text-sm font-medium text-gray-700 mb-1">
            Filière *
          </label>
          <select
            id="filiere_id"
            name="filiere_id"
            value={formData.filiere_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
          >
            <option value="">Sélectionner une filière</option>
            {filieres.map((f: any) => (
              <option key={f.id} value={f.id}>{f.nom}</option>
            ))}
          </select>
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
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
          >
            <option value="">Sélectionner un niveau</option>
            {niveaux.map((n: any) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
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
            disabled={!formData.filiere_id}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 disabled:bg-gray-100"
          >
            <option value="">Toutes les options</option>
            {optionsForFiliere.map((o: any) => (
              <option key={o.id} value={o.id}>{o.nom}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="cours_id" className="block text-sm font-medium text-gray-700 mb-1">
            Cours *
          </label>
          <select
            id="cours_id"
            name="cours_id"
            value={formData.cours_id}
            onChange={handleChange}
            disabled={!formData.filiere_id || !formData.niveau}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 disabled:bg-gray-100 ${errors.cours_id ? 'border-slate-400' : 'border-gray-300'
              }`}
          >
            <option value="">
              {!formData.filiere_id || !formData.niveau
                ? 'Choisissez filière et niveau'
                : filteredCourses.length === 0
                  ? 'Aucun cours pour ce choix'
                  : 'Sélectionner un cours'}
            </option>
            {filteredCourses.map((course: any) => (
              <option key={course.id} value={course.id}>
                {course.code} - {course.intitule}
              </option>
            ))}
          </select>
          {errors.cours_id && (
            <p className="mt-1 text-sm text-slate-700">{errors.cours_id}</p>
          )}
          {formData.cours_id && (
            <p className="mt-1 text-sm text-gray-500">
              {getCourseInfo(formData.cours_id)}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="salle_id" className="block text-sm font-medium text-gray-700 mb-1">
            Salle *
          </label>
          <select
            id="salle_id"
            name="salle_id"
            value={formData.salle_id}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 ${errors.salle_id ? 'border-slate-400' : 'border-gray-300'
              }`}
          >
            <option value="">Sélectionner une salle</option>
            {rooms.map((room: any) => (
              <option key={room.id} value={room.id}>
                {room.nom}
              </option>
            ))}
          </select>
          {errors.salle_id && (
            <p className="mt-1 text-sm text-slate-700">{errors.salle_id}</p>
          )}
          {formData.salle_id && (
            <p className="mt-1 text-sm text-gray-500">
              {getRoomInfo(formData.salle_id)}
            </p>
          )}
        </div>
      </div>

      {/* Séance mutualisée : ajouter d'autres cours (autres options qui participent ensemble) */}
      {formData.cours_id && otherCourses.length > 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <p className="text-sm font-medium text-gray-700 mb-1">
            Autres cours participants <span className="font-normal text-gray-400">(optionnel)</span>
          </p>
          <p className="text-xs text-gray-500 mb-2">
            Cochez d'autres cours si plusieurs options assistent à cette même séance (même salle, même créneau).
          </p>
          <div className="max-h-36 overflow-y-auto space-y-1">
            {otherCourses.map((c: any) => (
              <label key={c.id} className="flex items-center gap-2 text-sm text-gray-700 px-1 py-0.5 hover:bg-white rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={additionalCoursIds.includes(c.id)}
                  onChange={() => toggleAdditionalCours(c.id)}
                  className="rounded border-gray-300"
                />
                <span className="truncate">
                  {c.code} — {c.intitule}
                  {c.options?.length > 0 && (
                    <span className="text-gray-400"> · {c.options.map((o: any) => o.nom).join(', ')}</span>
                  )}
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

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
            Date *
          </label>
          <input
            type="date"
            id="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            min={new Date().toISOString().split('T')[0]}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 ${errors.date ? 'border-slate-400' : 'border-gray-300'
              }`}
          />
          {errors.date && (
            <p className="mt-1 text-sm text-slate-700">{errors.date}</p>
          )}
        </div>

        <div>
          <label htmlFor="heure_debut" className="block text-sm font-medium text-gray-700 mb-1">
            Heure de début *
          </label>
          <input
            type="time"
            id="heure_debut"
            name="heure_debut"
            value={formData.heure_debut}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 ${errors.heure_debut ? 'border-slate-400' : 'border-gray-300'
              }`}
          />
          {errors.heure_debut && (
            <p className="mt-1 text-sm text-slate-700">{errors.heure_debut}</p>
          )}
        </div>

        <div>
          <label htmlFor="heure_fin" className="block text-sm font-medium text-gray-700 mb-1">
            Heure de fin *
          </label>
          <input
            type="time"
            id="heure_fin"
            name="heure_fin"
            value={formData.heure_fin}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 ${errors.heure_fin ? 'border-slate-400' : 'border-gray-300'
              }`}
          />
          {errors.heure_fin && (
            <p className="mt-1 text-sm text-slate-700">{errors.heure_fin}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
            Type *
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 ${errors.type ? 'border-slate-400' : 'border-gray-300'
              }`}
          >
            <option value="">Sélectionner un type</option>
            <option value="cours">Cours</option>
            <option value="td">Travaux Dirigés</option>
            <option value="tp">Travaux Pratiques</option>
            <option value="examen">Examen</option>
            <option value="rattrapage">Rattrapage</option>
            <option value="seminaire">Séminaire</option>
            <option value="autre">Autre</option>
          </select>
          {errors.type && (
            <p className="mt-1 text-sm text-slate-700">{errors.type}</p>
          )}
        </div>

        <div className="flex items-end">
          <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex-1">
            <p className="text-sm text-slate-700">
              <span className="font-medium">Durée :</span>
              {formData.heure_debut && formData.heure_fin ? (
                (() => {
                  const start = new Date(`2000-01-01T${formData.heure_debut}`);
                  const end = new Date(`2000-01-01T${formData.heure_fin}`);
                  const duration = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
                  return ` ${duration} heure(s)`;
                })()
              ) : (
                ' Non définie'
              )}
            </p>
          </div>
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
          className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          Ajouter la séance
        </button>
      </div>
    </form>
  );
};

export default AddSessionForm;



