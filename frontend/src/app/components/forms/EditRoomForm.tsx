import { useState } from 'react';
import { AlertCircle, DoorOpen, Users } from 'lucide-react';

interface Salle {
  id: number;
  nom: string;
  capacite: number;
}

interface EditRoomFormProps {
  roomId: number;
  initialRoom?: { nom: string; capacite: number };
  existingRooms?: Salle[];
  onSubmit: (data: Partial<Salle>) => void;
  onCancel: () => void;
}

export default function EditRoomForm({ roomId, initialRoom, existingRooms = [], onSubmit, onCancel }: EditRoomFormProps) {
  const [formData, setFormData] = useState<Partial<Salle>>({
    nom: initialRoom?.nom || '',
    capacite: initialRoom?.capacite || 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleChange = (field: keyof Salle, value: string | number) => {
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
    const nomTrimmed = formData.nom?.trim() ?? '';

    if (!nomTrimmed) {
      newErrors.nom = 'Le nom de la salle est requis';
    } else {
      // Exclure la salle en cours d'édition de la vérification
      const duplicate = existingRooms.find(
        r => r.id !== roomId && r.nom.trim().toLowerCase() === nomTrimmed.toLowerCase()
      );
      if (duplicate) {
        newErrors.nom = `Une salle nommée "${duplicate.nom}" existe déjà`;
      }
    }

    if (!formData.capacite || formData.capacite <= 0) {
      newErrors.capacite = 'La capacité doit être un nombre positif';
    }
    if (formData.capacite && formData.capacite > 500) {
      newErrors.capacite = 'La capacité ne peut pas dépasser 500 places';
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
        capacite: formData.capacite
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
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <DoorOpen className="w-5 h-5 mr-2 text-slate-700" />
          Modifier une salle
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de la salle <span className="text-slate-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom || ''}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none ${errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
                }`}
              placeholder="Ex: Salle A104"
            />
            {errors.nom && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.nom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Capacité <span className="text-slate-500">*</span>
            </label>
            <input
              type="number"
              value={formData.capacite || ''}
              onChange={(e) => handleChange('capacite', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none ${errors.capacite ? 'border-slate-400 bg-gray-50' : 'border-gray-300'
                }`}
              placeholder="30"
              min="1"
              max="500"
            />
            {errors.capacite && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.capacite}
              </div>
            )}
          </div>
        </div>
      </div>

      {(formData.capacite || 0) > 0 && (
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
          <div className="flex items-center text-sm text-gray-600">
            <Users className="w-4 h-4 mr-2" />
            Capacité: {formData.capacite} places
          </div>
        </div>
      )}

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
          className="px-6 py-2.5 text-white bg-slate-900 border border-transparent rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Mise à jour...' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}



