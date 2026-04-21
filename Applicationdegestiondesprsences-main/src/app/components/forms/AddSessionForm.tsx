import React, { useState, useEffect } from 'react';

interface AddSessionFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  courses?: any[];
  rooms?: any[];
}

interface SessionFormData {
  cours_id: string;
  salle_id: string;
  date: string;
  heure_debut: string;
  heure_fin: string;
  type: string;
  description: string;
}

const AddSessionForm: React.FC<AddSessionFormProps> = ({ 
  onSubmit, 
  onCancel, 
  courses = [], 
  rooms = [] 
}) => {
  const [formData, setFormData] = useState<SessionFormData>({
    cours_id: '',
    salle_id: '',
    date: '',
    heure_debut: '',
    heure_fin: '',
    type: 'cours',
    description: ''
  });
  const [errors, setErrors] = useState<Partial<SessionFormData>>({});

  // Set default date to today
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setFormData(prev => ({ ...prev, date: today }));
  }, []);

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

    // Validate time logic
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
      // Combine date and time for full datetime
      const startDateTime = `${formData.date}T${formData.heure_debut}:00`;
      const endDateTime = `${formData.date}T${formData.heure_fin}:00`;

      onSubmit({
        cours_id: Number(formData.cours_id),
        salle_id: Number(formData.salle_id),
        date: formData.date,
        heure_debut: formData.heure_debut,
        heure_fin: formData.heure_fin,
        type: formData.type,
        description: formData.description.trim()
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.cours_id ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Sélectionner un cours</option>
            {courses.map((course: any) => (
              <option key={course.id} value={course.id}>
                {course.code} - {course.intitule}
              </option>
            ))}
          </select>
          {errors.cours_id && (
            <p className="mt-1 text-sm text-red-600">{errors.cours_id}</p>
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.salle_id ? 'border-red-500' : 'border-gray-300'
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
            <p className="mt-1 text-sm text-red-600">{errors.salle_id}</p>
          )}
          {formData.salle_id && (
            <p className="mt-1 text-sm text-gray-500">
              {getRoomInfo(formData.salle_id)}
            </p>
          )}
        </div>
      </div>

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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.date ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.date && (
            <p className="mt-1 text-sm text-red-600">{errors.date}</p>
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.heure_debut ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.heure_debut && (
            <p className="mt-1 text-sm text-red-600">{errors.heure_debut}</p>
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.heure_fin ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.heure_fin && (
            <p className="mt-1 text-sm text-red-600">{errors.heure_fin}</p>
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.type ? 'border-red-500' : 'border-gray-300'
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
            <p className="mt-1 text-sm text-red-600">{errors.type}</p>
          )}
        </div>

        <div className="flex items-end">
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 flex-1">
            <p className="text-sm text-blue-700">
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
          placeholder="Notes ou remarques sur la séance..."
        />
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
          Ajouter la séance
        </button>
      </div>
    </form>
  );
};

export default AddSessionForm;
