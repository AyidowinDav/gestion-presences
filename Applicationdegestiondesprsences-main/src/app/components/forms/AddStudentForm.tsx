import { useState } from 'react';
import { User, GraduationCap, CreditCard } from 'lucide-react';
import { apiService } from '../../services/api';

interface AddStudentFormProps {
  onSubmit: (data: StudentFormData) => void;
  onCancel: () => void;
  filieres: Array<{ id: number; nom: string; code: string }>;
  options: Array<{ id: number; nom: string; code: string; filiere_id: number }>;
}

interface StudentFormData {
  nom: string;
  prenom: string;
  matricule: string;
  niveau: string;
  filiereId: number;
  optionId?: number;
  uid_rfid?: string;
  qr_code_data?: string;
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];

export default function AddStudentForm({ onSubmit, onCancel, filieres, options }: AddStudentFormProps) {
  const [formData, setFormData] = useState<StudentFormData>({
    nom: '',
    prenom: '',
    matricule: '',
    niveau: 'L1',
    filiereId: 0,
    optionId: 0,
    uid_rfid: '',
    qr_code_data: ''
  });

  const [errors, setErrors] = useState<Partial<StudentFormData> & { general?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Partial<StudentFormData> = {};

    if (!formData.nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!formData.prenom.trim()) newErrors.prenom = 'Le prénom est requis';
    if (!formData.matricule.trim()) newErrors.matricule = 'Le matricule est requis';
    if (formData.filiereId === 0) newErrors.filiereId = 'La filière est requise';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Vérifier l'unicité avant la soumission
      const isUnique = await apiService.checkEtudiantUniqueness(formData.nom, formData.prenom);

      if (!isUnique) {
        setErrors({ general: 'Un étudiant avec le même nom et prénom existe déjà' });
        return;
      }

      // Ajouter automatiquement le statut 'actif' lors de la création
      const studentDataWithStatus = {
        ...formData,
        statut: 'actif'
      };
      onSubmit(studentDataWithStatus);
    } catch (error: any) {
      setErrors({ general: error.message || 'Erreur lors de la vérification' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: keyof StudentFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value
    }));

    // Effacer l'erreur quand l'utilisateur commence à taper
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  const filteredOptions = options.filter(option => option.filiere_id === formData.filiereId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="w-4 h-4 inline mr-2" />
            Nom *
          </label>
          <input
            type="text"
            value={formData.nom}
            onChange={(e) => handleChange('nom')(e)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.nom ? 'border-red-500' : 'border-gray-300'
              }`}
            placeholder="Nom de l'étudiant"
          />
          {errors.nom && (
            <p className="mt-1 text-sm text-red-600">{errors.nom}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="w-4 h-4 inline mr-2" />
            Prénom *
          </label>
          <input
            type="text"
            value={formData.prenom}
            onChange={(e) => handleChange('prenom')(e)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.prenom ? 'border-red-500' : 'border-gray-300'
              }`}
            placeholder="Prénom de l'étudiant"
          />
          {errors.prenom && (
            <p className="mt-1 text-sm text-red-600">{errors.prenom}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="w-4 h-4 inline mr-2" />
            Matricule *
          </label>
          <input
            type="text"
            value={formData.matricule}
            onChange={(e) => handleChange('matricule')(e)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.matricule ? 'border-red-500' : 'border-gray-300'
              }`}
            placeholder="Ex: ETU2024001"
          />
          {errors.matricule && (
            <p className="mt-1 text-sm text-red-600">{errors.matricule}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <GraduationCap className="w-4 h-4 inline mr-2" />
            Niveau *
          </label>
          <select
            value={formData.niveau}
            onChange={(e) => handleChange('niveau')(e)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.niveau ? 'border-red-500' : 'border-gray-300'
              }`}
          >
            {niveaux.map(niveau => (
              <option key={niveau} value={niveau}>
                {niveau}
              </option>
            ))}
          </select>
          {errors.niveau && (
            <p className="mt-1 text-sm text-red-600">{errors.niveau}</p>
          )}
        </div>


        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="w-4 h-4 inline mr-2" />
            Filière *
          </label>
          <select
            value={formData.filiereId}
            onChange={(e) => handleChange('filiereId')(e)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.filiereId ? 'border-red-500' : 'border-gray-300'
              }`}
          >
            <option value="">Sélectionner une filière</option>
            {filieres.map(filiere => (
              <option key={filiere.id} value={filiere.id}>
                {filiere.nom} ({filiere.code})
              </option>
            ))}
          </select>
          {errors.filiereId && (
            <p className="mt-1 text-sm text-red-600">{errors.filiereId}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="w-4 h-4 inline mr-2" />
            Option
          </label>
          <select
            value={formData.optionId}
            onChange={(e) => handleChange('optionId')(e)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${errors.optionId ? 'border-red-500' : 'border-gray-300'
              }`}
            disabled={!formData.filiereId}
          >
            <option value="">Sélectionner une option</option>
            {filteredOptions.map(option => (
              <option key={option.id} value={option.id}>
                {option.nom} ({option.code})
              </option>
            ))}
          </select>
          {errors.optionId && (
            <p className="mt-1 text-sm text-red-600">{errors.optionId}</p>
          )}
        </div>


        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="w-4 h-4 inline mr-2" />
            UID RFID
          </label>
          <input
            type="text"
            value={formData.uid_rfid}
            onChange={(e) => handleChange('uid_rfid')(e)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="UID de la carte RFID"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="w-4 h-4 inline mr-2" />
            QR Code
          </label>
          <input
            type="text"
            value={formData.qr_code_data}
            onChange={(e) => handleChange('qr_code_data')(e)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Données du QR Code"
          />
        </div>
      </div>

      {errors.general && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">{errors.general}</p>
        </div>
      )}

      <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {isSubmitting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Vérification...
            </>
          ) : (
            'Ajouter l\'étudiant'
          )}
        </button>
      </div>
    </form>
  );
}
