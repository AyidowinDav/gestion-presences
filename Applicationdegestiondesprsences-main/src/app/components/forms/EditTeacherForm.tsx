import { useState, useEffect } from 'react';
import { AlertCircle, User, Mail, Phone, Calendar, MapPin, Award, CreditCard, QrCode } from 'lucide-react';

interface Enseignant {
  id: number;
  nom: string;
  prenom: string;
  grade: string;
  uidRfid?: string;
  qrCodeData?: string;
  email?: string;
  telephone?: string;
  dateNaissance?: string;
  lieuNaissance?: string;
  adresse?: string;
  specialite?: string;
  experience?: number;
}

interface EditTeacherFormProps {
  teacherId: number;
  onSubmit: (data: Partial<Enseignant>) => void;
  onCancel: () => void;
}

export default function EditTeacherForm({ teacherId, onSubmit, onCancel }: EditTeacherFormProps) {
  const [formData, setFormData] = useState<Partial<Enseignant>>({
    nom: '',
    prenom: '',
    grade: '',
    email: '',
    telephone: '',
    dateNaissance: '',
    lieuNaissance: '',
    adresse: '',
    specialite: '',
    experience: 0,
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
      // En production, charger les données depuis l'API
      // Pour l'instant, utiliser des données mockées pour l'enseignant 2
      if (teacherId === 2) {
        const mockTeacher: Partial<Enseignant> = {
          nom: 'Dupont',
          prenom: 'Jean',
          grade: 'Professeur',
          email: 'jean.dupont@university.edu',
          telephone: '+33 6 12 34 56 78',
          dateNaissance: '1975-03-15',
          lieuNaissance: 'Paris',
          adresse: '123 Rue de l\'Université, 75005 Paris',
          specialite: 'Intelligence Artificielle et Machine Learning',
          experience: 15,
          uidRfid: 'RFID123456789',
          qrCodeData: 'QR123456789'
        };
        setFormData(mockTeacher);
      }
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données de l\'enseignant' });
    }
  };

  const handleChange = (field: keyof Enseignant, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Effacer l'erreur pour ce champ
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.nom?.trim()) {
      newErrors.nom = 'Le nom est requis';
    }
    if (!formData.prenom?.trim()) {
      newErrors.prenom = 'Le prénom est requis';
    }
    if (!formData.grade?.trim()) {
      newErrors.grade = 'Le grade est requis';
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'L\'email n\'est pas valide';
    }
    if (formData.experience !== undefined && (formData.experience < 0 || formData.experience > 100)) {
      newErrors.experience = 'L\'expérience doit être entre 0 et 100 ans';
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
        ...formData,
        nom: formData.nom?.trim(),
        prenom: formData.prenom?.trim(),
        grade: formData.grade?.trim(),
        email: formData.email?.trim() || undefined,
        telephone: formData.telephone?.trim() || undefined,
        dateNaissance: formData.dateNaissance || undefined,
        lieuNaissance: formData.lieuNaissance?.trim() || undefined,
        adresse: formData.adresse?.trim() || undefined,
        specialite: formData.specialite?.trim() || undefined,
        experience: formData.experience || 0,
        uidRfid: formData.uidRfid?.trim() || undefined,
        qrCodeData: formData.qrCodeData?.trim() || undefined
      };

      await onSubmit(submitData);
    } catch (err: any) {
      setErrors({ general: err.message || 'Erreur lors de la mise à jour' });
    } finally {
      setLoading(false);
    }
  };

  const grades = [
    'Professeur',
    'Maître de conférences',
    'Chargé de cours',
    'Assistant',
    'Vacataire'
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informations de base */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <User className="w-5 h-5 mr-2 text-blue-600" />
          Informations de base
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom || ''}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.nom ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Nom de l'enseignant"
            />
            {errors.nom && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.nom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Prénom <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.prenom || ''}
              onChange={(e) => handleChange('prenom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.prenom ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Prénom de l'enseignant"
            />
            {errors.prenom && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.prenom}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Grade <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.grade || ''}
              onChange={(e) => handleChange('grade', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.grade ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            >
              <option value="">Sélectionner un grade</option>
              {grades.map(grade => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
            {errors.grade && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.grade}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Années d'expérience
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.experience || 0}
              onChange={(e) => handleChange('experience', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.experience ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Nombre d'années"
            />
            {errors.experience && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.experience}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Contact */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Mail className="w-5 h-5 mr-2 text-blue-600" />
          Contact
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              value={formData.email || ''}
              onChange={(e) => handleChange('email', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.email ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="email@exemple.com"
            />
            {errors.email && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.email}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Téléphone
            </label>
            <input
              type="tel"
              value={formData.telephone || ''}
              onChange={(e) => handleChange('telephone', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.telephone ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="+33 6 12 34 56 78"
            />
            {errors.telephone && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.telephone}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Informations personnelles */}
      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Calendar className="w-5 h-5 mr-2 text-blue-600" />
          Informations personnelles
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date de naissance
            </label>
            <input
              type="date"
              value={formData.dateNaissance || ''}
              onChange={(e) => handleChange('dateNaissance', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.dateNaissance ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
            />
            {errors.dateNaissance && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.dateNaissance}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Lieu de naissance
            </label>
            <input
              type="text"
              value={formData.lieuNaissance || ''}
              onChange={(e) => handleChange('lieuNaissance', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.lieuNaissance ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ville de naissance"
            />
            {errors.lieuNaissance && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.lieuNaissance}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Adresse
            </label>
            <input
              type="text"
              value={formData.adresse || ''}
              onChange={(e) => handleChange('adresse', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.adresse ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Adresse complète"
            />
            {errors.adresse && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.adresse}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Professionnel */}
      <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Award className="w-5 h-5 mr-2 text-blue-600" />
          Professionnel
        </h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Spécialité
          </label>
          <input
            type="text"
            value={formData.specialite || ''}
            onChange={(e) => handleChange('specialite', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
              errors.specialite ? 'border-red-500 bg-red-50' : 'border-gray-300'
            }`}
            placeholder="Domaine de spécialisation"
          />
          {errors.specialite && (
            <div className="flex items-center mt-1 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4 mr-1" />
              {errors.specialite}
            </div>
          )}
        </div>
      </div>

      {/* Identification */}
      <div className="bg-orange-50 p-6 rounded-lg border border-orange-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <CreditCard className="w-5 h-5 mr-2 text-blue-600" />
          Identification
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Carte RFID
            </label>
            <input
              type="text"
              value={formData.uidRfid || ''}
              onChange={(e) => handleChange('uidRfid', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono ${
                errors.uidRfid ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="ID de la carte RFID"
            />
            {errors.uidRfid && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.uidRfid}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              QR Code
            </label>
            <input
              type="text"
              value={formData.qrCodeData || ''}
              onChange={(e) => handleChange('qrCodeData', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono ${
                errors.qrCodeData ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Données du QR code"
            />
            {errors.qrCodeData && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.qrCodeData}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Message d'erreur général */}
      {errors.general && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <p className="text-red-700">{errors.general}</p>
          </div>
        </div>
      )}

      {/* Boutons d'action */}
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
          className="px-6 py-2.5 text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Mise à jour...' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}
