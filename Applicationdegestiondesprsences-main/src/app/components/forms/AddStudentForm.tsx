import { useState } from 'react';
import { AlertCircle, User, GraduationCap, CreditCard } from 'lucide-react';
import { apiService } from '../../services/api';

interface AddStudentFormProps {
  onSubmit: (data: StudentFormData) => void;
  onCancel: () => void;
  filieres: Array<{ id: number; nom: string; code: string }>;
  options: Array<{ id: number; nom: string; code: string; filiere_id: number }>;
}

interface StudentFormData {
  matricule: string;
  nom: string;
  prenom: string;
  niveau: string;
  statut: string;
  filiere_id?: number;
  option_id?: number;
  uid_rfid?: string;
  qr_code_data?: string;
}

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];

export default function AddStudentForm({ onSubmit, onCancel, filieres, options }: AddStudentFormProps) {
  const [formData, setFormData] = useState({
    matricule: '',
    nom: '',
    prenom: '',
    niveau: 'L1',
    filiereId: 0,
    optionId: 0,
    uid_rfid: '',
    qr_code_data: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleFiliereChange = (filiereId: string) => {
    setFormData(prev => ({ ...prev, filiereId: parseInt(filiereId) || 0, optionId: 0 }));
    if (errors.filiereId) setErrors(prev => ({ ...prev, filiereId: '' }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.matricule.trim()) newErrors.matricule = 'Le matricule est requis';
    if (!formData.nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!formData.prenom.trim()) newErrors.prenom = 'Le prénom est requis';
    if (!formData.niveau) newErrors.niveau = 'Le niveau est requis';
    if (!formData.filiereId) newErrors.filiereId = 'La filière est requise';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const isUnique = await apiService.checkEtudiantUniqueness(formData.nom, formData.prenom);
      if (!isUnique) {
        setErrors({ general: 'Un étudiant avec le même nom et prénom existe déjà' });
        return;
      }

      onSubmit({
        matricule: formData.matricule.trim(),
        nom: formData.nom.trim(),
        prenom: formData.prenom.trim(),
        niveau: formData.niveau,
        statut: 'actif',
        filiere_id: formData.filiereId || undefined,
        option_id: formData.optionId || undefined,
        uid_rfid: formData.uid_rfid.trim() || undefined,
        qr_code_data: formData.qr_code_data.trim() || undefined,
      });
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de la vérification' });
    } finally {
      setLoading(false);
    }
  };

  const filteredOptions = options.filter(o => o.filiere_id === formData.filiereId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <User className="w-5 h-5 mr-2 text-green-600" />
          Informations de base
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Matricule <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.matricule}
              onChange={(e) => handleChange('matricule', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.matricule ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
              placeholder="Ex: ETU2024001"
            />
            {errors.matricule && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.matricule}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Niveau <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.niveau}
              onChange={(e) => handleChange('niveau', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.niveau ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
            >
              <option value="">Sélectionner un niveau</option>
              {niveaux.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            {errors.niveau && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.niveau}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.nom ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
              placeholder="Nom de l'étudiant"
            />
            {errors.nom && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.nom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Prénom <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.prenom}
              onChange={(e) => handleChange('prenom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.prenom ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
              placeholder="Prénom de l'étudiant"
            />
            {errors.prenom && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.prenom}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
          Informations académiques
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filière <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.filiereId}
              onChange={(e) => handleFiliereChange(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.filiereId ? 'border-red-500 bg-red-50' : 'border-gray-300'}`}
            >
              <option value={0}>Sélectionner une filière</option>
              {filieres.map(f => (
                <option key={f.id} value={f.id}>{f.nom} ({f.code})</option>
              ))}
            </select>
            {errors.filiereId && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.filiereId}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Option</label>
            <select
              value={formData.optionId}
              onChange={(e) => handleChange('optionId', parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
              disabled={!formData.filiereId}
            >
              <option value={0}>Sélectionner une option</option>
              {filteredOptions.map(o => (
                <option key={o.id} value={o.id}>{o.nom} ({o.code})</option>
              ))}
            </select>
            {formData.filiereId > 0 && filteredOptions.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">Aucune option disponible pour cette filière</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-orange-50 p-6 rounded-lg border border-orange-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <CreditCard className="w-5 h-5 mr-2 text-green-600" />
          Identification
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Carte RFID</label>
            <input
              type="text"
              value={formData.uid_rfid}
              onChange={(e) => handleChange('uid_rfid', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none font-mono"
              placeholder="ID de la carte RFID"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">QR Code</label>
            <input
              type="text"
              value={formData.qr_code_data}
              onChange={(e) => handleChange('qr_code_data', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none font-mono"
              placeholder="Données du QR code"
            />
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
          {loading ? (
            <span className="flex items-center">
              <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
              Vérification...
            </span>
          ) : "Ajouter l'étudiant"}
        </button>
      </div>
    </form>
  );
}
