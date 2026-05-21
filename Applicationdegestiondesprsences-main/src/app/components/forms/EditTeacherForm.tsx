import { useState, useEffect } from 'react';
import { AlertCircle, User, CreditCard } from 'lucide-react';
import apiService from '../../services/api';

interface Enseignant {
  id: number;
  nom: string;
  prenom: string;
  grade: string;
  uidRfid?: string;
  qrCodeData?: string;
}

interface EditTeacherFormProps {
  teacherId: number;
  onSubmit: (data: Partial<Enseignant>) => void;
  onCancel: () => void;
}

const grades = ['Professeur', 'Maître de conférences', 'Chargé de cours', 'Assistant', 'Vacataire'];

export default function EditTeacherForm({ teacherId, onSubmit, onCancel }: EditTeacherFormProps) {
  const [formData, setFormData] = useState<Partial<Enseignant>>({
    nom: '',
    prenom: '',
    grade: '',
    uidRfid: '',
    qrCodeData: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTeacherData();
  }, [teacherId]);

  const loadTeacherData = async () => {
    try {
      const enseignant = await apiService.getEnseignant(teacherId);
      setFormData({
        nom: enseignant.nom,
        prenom: enseignant.prenom,
        grade: enseignant.grade,
        uidRfid: enseignant.uidRfid || '',
        qrCodeData: enseignant.qrCodeData || '',
      });
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données de l\'enseignant' });
    }
  };

  const handleChange = (field: keyof Enseignant, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.nom?.trim()) newErrors.nom = 'Le nom est requis';
    if (!formData.prenom?.trim()) newErrors.prenom = 'Le prénom est requis';
    if (!formData.grade?.trim()) newErrors.grade = 'Le grade est requis';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setLoading(true);
      await onSubmit({
        nom: formData.nom?.trim(),
        prenom: formData.prenom?.trim(),
        grade: formData.grade?.trim(),
        uid_rfid: formData.uidRfid?.trim() || undefined,
        qr_code_data: formData.qrCodeData?.trim() || undefined,
      } as any);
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
          <User className="w-5 h-5 mr-2 text-slate-700" />
          Informations de base
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom <span className="text-slate-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom || ''}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none ${errors.nom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Nom de l'enseignant"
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
              value={formData.prenom || ''}
              onChange={(e) => handleChange('prenom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none ${errors.prenom ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
              placeholder="Prénom de l'enseignant"
            />
            {errors.prenom && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.prenom}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Grade <span className="text-slate-500">*</span>
            </label>
            <select
              value={formData.grade || ''}
              onChange={(e) => handleChange('grade', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none ${errors.grade ? 'border-slate-400 bg-gray-50' : 'border-gray-300'}`}
            >
              <option value="">Sélectionner un grade</option>
              {grades.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
            {errors.grade && (
              <div className="flex items-center mt-1 text-slate-700 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />{errors.grade}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <CreditCard className="w-5 h-5 mr-2 text-slate-700" />
          Identification
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Carte RFID</label>
            <input
              type="text"
              value={formData.uidRfid || ''}
              onChange={(e) => handleChange('uidRfid', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none font-mono"
              placeholder="ID de la carte RFID"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">QR Code</label>
            <input
              type="text"
              value={formData.qrCodeData || ''}
              onChange={(e) => handleChange('qrCodeData', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none font-mono"
              placeholder="Données du QR code"
            />
          </div>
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
          className="px-6 py-2.5 text-white bg-slate-900 border border-transparent rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 transition-colors shadow-lg shadow-slate-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Mise à jour...' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}



