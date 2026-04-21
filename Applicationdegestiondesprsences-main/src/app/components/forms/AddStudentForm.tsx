import { useState } from 'react';
import { User, Mail, Phone, GraduationCap, CreditCard } from 'lucide-react';

interface AddStudentFormProps {
  onSubmit: (data: StudentFormData) => void;
  onCancel: () => void;
  filieres: Array<{ id: number; nom: string; code: string }>;
  options: Array<{ id: number; nom: string; code: string; filiere: { id: number; nom: string } }>;
}

interface StudentFormData {
  nom: string;
  prenom: string;
  matricule: string;
  niveau: string;
  statut: string;
  filiereId: number;
  optionId?: number;
  email?: string;
  telephone?: string;
  uidRfid?: string;
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
const statuts = ['actif', 'inactif', 'en attente'];

export default function AddStudentForm({ onSubmit, onCancel, filieres, options }: AddStudentFormProps) {
  const [formData, setFormData] = useState<StudentFormData>({
    nom: '',
    prenom: '',
    matricule: '',
    niveau: 'L1',
    statut: 'actif',
    filiereId: 0,
    optionId: 0,
    email: '',
    telephone: '',
    uidRfid: ''
  });

  const [errors, setErrors] = useState<Partial<StudentFormData>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<StudentFormData> = {};

    if (!formData.nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!formData.prenom.trim()) newErrors.prenom = 'Le prénom est requis';
    if (!formData.matricule.trim()) newErrors.matricule = 'Le matricule est requis';
    if (!formData.filiereId) newErrors.filiereId = 'La filière est requise';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      onSubmit(formData);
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

  const filteredOptions = options.filter(option => option.filiere.id === formData.filiereId);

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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.nom ? 'border-red-500' : 'border-gray-300'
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.prenom ? 'border-red-500' : 'border-gray-300'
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.matricule ? 'border-red-500' : 'border-gray-300'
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.niveau ? 'border-red-500' : 'border-gray-300'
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
            Statut *
          </label>
          <select
            value={formData.statut}
            onChange={(e) => handleChange('statut')(e)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.statut ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            {statuts.map(statut => (
              <option key={statut} value={statut}>
                {statut}
              </option>
            ))}
          </select>
          {errors.statut && (
            <p className="mt-1 text-sm text-red-600">{errors.statut}</p>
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.filiereId ? 'border-red-500' : 'border-gray-300'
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
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.optionId ? 'border-red-500' : 'border-gray-300'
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
            <Mail className="w-4 h-4 inline mr-2" />
            Email
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email')(e)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="email@universite.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Phone className="w-4 h-4 inline mr-2" />
            Téléphone
          </label>
          <input
            type="tel"
            value={formData.telephone}
            onChange={(e) => handleChange('telephone')(e)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="+221 123 456 789"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="w-4 h-4 inline mr-2" />
            UID RFID
          </label>
          <input
            type="text"
            value={formData.uidRfid}
            onChange={(e) => handleChange('uidRfid')(e)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="UID de la carte RFID"
          />
        </div>
      </div>

      <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Annuler
        </button>
        <button
          type="submit"
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
        >
          Ajouter l'étudiant
        </button>
      </div>
    </form>
  );
}
