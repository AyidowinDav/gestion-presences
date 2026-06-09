import { useState, useEffect } from 'react';
import { AlertCircle, User, GraduationCap, Shield } from 'lucide-react';
import apiService, { Centre, AnneeAcademique } from '../../services/api';

interface AddStudentFormProps {
  onSubmit: (data: StudentFormData) => void;
  onCancel: () => void;
  filieres: Array<{ id: number; nom: string; code: string }>;
  options: Array<{ id: number; nom: string; code: string; filiere_id?: number }>;
}

interface StudentFormData {
  matricule: string;
  nom: string;
  prenom: string;
  niveau: string;
  statut: string;
  filiere_id?: number;
  option_id?: number;
  centre_id?: number;
  annee_id?: number;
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
    centreId: 0,
    anneeId: 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [centres, setCentres] = useState<Centre[]>([]);
  const [annees, setAnnees] = useState<AnneeAcademique[]>([]);

  useEffect(() => {
    apiService.getCentres().then(setCentres).catch(() => setCentres([]));
    apiService.getAnneesAcademiques().then(setAnnees).catch(() => setAnnees([]));
  }, []);

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const handleFiliereChange = (filiereId: string) => {
    const id = parseInt(filiereId) || 0;
    setFormData(prev => ({ ...prev, filiereId: id, optionId: 0 }));
    if (errors.filiereId) setErrors(prev => ({ ...prev, filiereId: '' }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.matricule.trim()) newErrors.matricule = 'Le matricule est requis';
    if (!formData.nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!formData.prenom.trim()) newErrors.prenom = 'Le prénom est requis';
    if (!formData.niveau) newErrors.niveau = 'Le niveau est requis';
    if (!formData.filiereId) newErrors.filiereId = 'La filière est requise';
    if (!formData.optionId) newErrors.optionId = "L'option est requise pour l'inscription";
    if (!formData.centreId) newErrors.centreId = 'Le centre est requis';
    if (!formData.anneeId) newErrors.anneeId = "L'année académique est requise";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      onSubmit({
        matricule: formData.matricule.trim(),
        nom: formData.nom.trim(),
        prenom: formData.prenom.trim(),
        niveau: formData.niveau,
        statut: 'actif',
        filiere_id: formData.filiereId || undefined,
        option_id: formData.optionId || undefined,
        centre_id: formData.centreId || undefined,
        annee_id: formData.anneeId || undefined,
      });
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de l\'ajout' });
    } finally {
      setLoading(false);
    }
  };

  const filteredOptions = options.filter(o => o.filiere_id === formData.filiereId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <User className="w-5 h-5 mr-2 text-slate-700" />
          Informations de base
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Matricule <span className="text-slate-500">*</span>
            </label>
            <input
              type="text"
              value={formData.matricule}
              onChange={(e) => handleChange('matricule', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.matricule ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Ex: ETU2024001"
            />
            {errors.matricule && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.matricule}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Niveau <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.niveau}
              onChange={(e) => handleChange('niveau', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.niveau ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            >
              <option value="">Sélectionner un niveau</option>
              {niveaux.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            {errors.niveau && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.niveau}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom <span className="text-slate-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Nom de l'étudiant"
            />
            {errors.nom && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.nom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Prénom <span className="text-slate-500">*</span>
            </label>
            <input
              type="text"
              value={formData.prenom}
              onChange={(e) => handleChange('prenom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.prenom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Prénom de l'étudiant"
            />
            {errors.prenom && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.prenom}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <GraduationCap className="w-5 h-5 mr-2 text-slate-700" />
          Informations académiques
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filière <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.filiereId}
              onChange={(e) => handleFiliereChange(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.filiereId ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            >
              <option value={0}>Sélectionner une filière</option>
              {filieres.map(f => (
                <option key={f.id} value={f.id}>{f.nom} ({f.code})</option>
              ))}
            </select>
            {errors.filiereId && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.filiereId}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Option <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.optionId}
              onChange={(e) => handleChange('optionId', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.optionId ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              disabled={!formData.filiereId}
            >
              <option value={0}>Sélectionner une option</option>
              {filteredOptions.map(o => (
                <option key={o.id} value={o.id}>{o.nom} ({o.code})</option>
              ))}
            </select>
            {errors.optionId && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.optionId}
              </div>
            )}
            {formData.filiereId > 0 && filteredOptions.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">Aucune option disponible pour cette filière</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Centre <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.centreId}
              onChange={(e) => handleChange('centreId', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.centreId ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            >
              <option value={0}>Sélectionner un centre</option>
              {centres.map(c => (
                <option key={c.id} value={c.id}>{c.nom}</option>
              ))}
            </select>
            {errors.centreId && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.centreId}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Année académique <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.anneeId}
              onChange={(e) => handleChange('anneeId', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-slate-400 outline-none ${errors.anneeId ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            >
              <option value={0}>Sélectionner une année</option>
              {annees.map(a => (
                <option key={a.id} value={a.id}>{a.anneeAcademique}</option>
              ))}
            </select>
            {errors.anneeId && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.anneeId}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 flex items-start gap-3">
        <Shield className="w-5 h-5 text-slate-600 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-gray-700">Identification automatique</p>
          <p className="text-xs text-gray-500 mt-0.5">
            L'UID de carte RFID et les données QR code sont générés automatiquement par le système lors de l'enregistrement.
            Ils seront visibles dans la fiche de l'étudiant.
          </p>
        </div>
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



