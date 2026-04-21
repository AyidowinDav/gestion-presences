import { useState, useEffect } from 'react';
import { AlertCircle, User, Mail, Phone, Calendar, MapPin, GraduationCap, CreditCard, QrCode } from 'lucide-react';

interface Etudiant {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  niveau: string;
  statut: string;
  uidRfid?: string;
  qrCodeData?: string;
  email?: string;
  telephone?: string;
  dateNaissance?: string;
  lieuNaissance?: string;
  adresse?: string;
  filiere?: {
    id: number;
    nom: string;
    code: string;
  };
  option?: {
    id: number;
    nom: string;
    code: string;
  };
}

interface Filiere {
  id: number;
  nom: string;
  code: string;
}

interface Option {
  id: number;
  nom: string;
  code: string;
  filiere: Filiere;
}

interface EditStudentFormProps {
  studentId: number;
  filieres: Filiere[];
  options: Option[];
  onSubmit: (data: Partial<Etudiant>) => void;
  onCancel: () => void;
}

export default function EditStudentForm({ studentId, filieres, options, onSubmit, onCancel }: EditStudentFormProps) {
  const [formData, setFormData] = useState<Partial<Etudiant>>({
    matricule: '',
    nom: '',
    prenom: '',
    niveau: '',
    statut: '',
    email: '',
    telephone: '',
    dateNaissance: '',
    lieuNaissance: '',
    adresse: '',
    filiere: undefined,
    option: undefined,
    uidRfid: '',
    qrCodeData: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStudentData();
  }, [studentId]);

  const loadStudentData = async () => {
    try {
      // En production, charger les données depuis l'API
      // Pour l'instant, utiliser des données mockées pour l'étudiant 1
      if (studentId === 1) {
        const mockStudent: Partial<Etudiant> = {
          matricule: '2024001',
          nom: 'Martin',
          prenom: 'Sophie',
          niveau: 'M2',
          statut: 'Actif',
          email: 'sophie.martin@university.edu',
          telephone: '+33 6 98 76 54 32',
          dateNaissance: '2002-05-15',
          lieuNaissance: 'Lyon',
          adresse: '45 Avenue des Étudiants, 69000 Lyon',
          filiere: {
            id: 1,
            nom: 'Informatique',
            code: 'INFO'
          },
          option: {
            id: 2,
            nom: 'Intelligence Artificielle',
            code: 'IA'
          },
          uidRfid: 'RFID987654321',
          qrCodeData: 'QR987654321'
        };
        setFormData(mockStudent);
      }
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données de l\'étudiant' });
    }
  };

  const handleChange = (field: keyof Etudiant, value: string | number | any) => {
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

  const handleFiliereChange = (filiereId: string) => {
    const filiere = filieres.find(f => f.id === parseInt(filiereId));
    setFormData(prev => ({
      ...prev,
      filiere,
      option: undefined // Réinitialiser l'option quand la filière change
    }));
  };

  const handleOptionChange = (optionId: string) => {
    const option = options.find(o => o.id === parseInt(optionId));
    setFormData(prev => ({
      ...prev,
      option
    }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.matricule?.trim()) {
      newErrors.matricule = 'Le matricule est requis';
    }
    if (!formData.nom?.trim()) {
      newErrors.nom = 'Le nom est requis';
    }
    if (!formData.prenom?.trim()) {
      newErrors.prenom = 'Le prénom est requis';
    }
    if (!formData.niveau?.trim()) {
      newErrors.niveau = 'Le niveau est requis';
    }
    if (!formData.statut?.trim()) {
      newErrors.statut = 'Le statut est requis';
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'L\'email n\'est pas valide';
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
      const submitData: Partial<Etudiant> = {
        matricule: formData.matricule?.trim(),
        nom: formData.nom?.trim(),
        prenom: formData.prenom?.trim(),
        niveau: formData.niveau?.trim(),
        statut: formData.statut?.trim(),
        email: formData.email?.trim() || undefined,
        telephone: formData.telephone?.trim() || undefined,
        dateNaissance: formData.dateNaissance || undefined,
        lieuNaissance: formData.lieuNaissance?.trim() || undefined,
        adresse: formData.adresse?.trim() || undefined,
        filiere: formData.filiere,
        option: formData.option,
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

  const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
  const statuts = ['Actif', 'Inactif', 'Suspendu'];

  // Filtrer les options en fonction de la filière sélectionnée
  const filteredOptions = formData.filiere?.id
    ? options.filter(option => option.filiere.id === formData.filiere.id)
    : [];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informations de base */}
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
              value={formData.matricule || ''}
              onChange={(e) => handleChange('matricule', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.matricule ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
              placeholder="2024001"
            />
            {errors.matricule && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.matricule}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Statut <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.statut || ''}
              onChange={(e) => handleChange('statut', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.statut ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
            >
              <option value="">Sélectionner un statut</option>
              {statuts.map(statut => (
                <option key={statut} value={statut}>
                  {statut}
                </option>
              ))}
            </select>
            {errors.statut && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.statut}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom || ''}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.nom ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
              placeholder="Nom de l'étudiant"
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.prenom ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
              placeholder="Prénom de l'étudiant"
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
              Niveau <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.niveau || ''}
              onChange={(e) => handleChange('niveau', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.niveau ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
            >
              <option value="">Sélectionner un niveau</option>
              {niveaux.map(niveau => (
                <option key={niveau} value={niveau}>
                  {niveau}
                </option>
              ))}
            </select>
            {errors.niveau && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.niveau}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Académique */}
      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <GraduationCap className="w-5 h-5 mr-2 text-green-600" />
          Informations académiques
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filière
            </label>
            <select
              value={formData.filiere?.id || ''}
              onChange={(e) => handleFiliereChange(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none border-gray-300"
            >
              <option value="">Sélectionner une filière</option>
              {filieres.map(filiere => (
                <option key={filiere.id} value={filiere.id}>
                  {filiere.nom} ({filiere.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Option
            </label>
            <select
              value={formData.option?.id || ''}
              onChange={(e) => handleOptionChange(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none border-gray-300"
              disabled={!formData.filiere}
            >
              <option value="">Sélectionner une option</option>
              {filteredOptions.map(option => (
                <option key={option.id} value={option.id}>
                  {option.nom} ({option.code})
                </option>
              ))}
            </select>
            {formData.filiere?.id && filteredOptions.length === 0 && (
              <p className="text-sm text-gray-500 mt-1">Aucune option disponible pour cette filière</p>
            )}
          </div>
        </div>
      </div>

      {/* Contact */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Mail className="w-5 h-5 mr-2 text-green-600" />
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.email ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.telephone ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
      <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Calendar className="w-5 h-5 mr-2 text-green-600" />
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.dateNaissance ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.lieuNaissance ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none ${errors.adresse ? 'border-red-500 bg-red-50' : 'border-gray-300'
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

      {/* Identification */}
      <div className="bg-orange-50 p-6 rounded-lg border border-orange-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <CreditCard className="w-5 h-5 mr-2 text-green-600" />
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none font-mono ${errors.uidRfid ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none font-mono ${errors.qrCodeData ? 'border-red-500 bg-red-50' : 'border-gray-300'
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
          className="px-6 py-2.5 text-white bg-green-600 border border-transparent rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors shadow-lg shadow-green-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Mise à jour...' : 'Mettre à jour'}
        </button>
      </div>
    </form>
  );
}
