import { useState, useEffect } from 'react';
import { AlertCircle, DoorOpen, Users, Monitor, MapPin, CreditCard, QrCode, Wifi, Projector } from 'lucide-react';

interface Salle {
  id: number;
  nom: string;
  capacite: number;
  uidRfid?: string;
  qrCodeData?: string;
  description?: string;
  etage?: string;
  batiment?: string;
  type?: string;
  equipements?: string[];
}

interface EditRoomFormProps {
  roomId: number;
  onSubmit: (data: Partial<Salle>) => void;
  onCancel: () => void;
}

const typesSalle = [
  'Salle de cours',
  'Salle de TP',
  'Salle de TD',
  'Amphithéâtre',
  'Laboratoire',
  'Salle de réunion',
  'Bibliothèque',
  'Autre'
];

const equipementsDisponibles = [
  'Projecteur',
  'Tableau blanc interactif',
  'WiFi',
  'Climatisation',
  'Chauffage',
  'Prises électriques',
  'Système audio',
  'Ordinateur',
  'Connexion internet',
  'Tableau blanc',
  'Rétroprojecteur',
  'Écran tactile',
  'Imprimante',
  'Scanner'
];

export default function EditRoomForm({ roomId, onSubmit, onCancel }: EditRoomFormProps) {
  const [formData, setFormData] = useState<Partial<Salle>>({
    nom: '',
    capacite: 0,
    description: '',
    etage: '',
    batiment: '',
    type: '',
    equipements: [],
    uidRfid: '',
    qrCodeData: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRoomData();
  }, [roomId]);

  const loadRoomData = async () => {
    try {
      // En production, charger les données depuis l'API
      // Pour l'instant, utiliser des données mockées pour la salle 4
      if (roomId === 4) {
        const mockRoom: Partial<Salle> = {
          nom: 'Salle B205',
          capacite: 25,
          description: 'Salle de travaux pratiques équipée de postes informatiques modernes',
          etage: '2ème étage',
          batiment: 'Bâtiment B',
          type: 'Salle de TP',
          equipements: [
            'Ordinateur',
            'WiFi',
            'Projecteur',
            'Climatisation',
            'Prises électriques',
            'Tableau blanc interactif'
          ],
          uidRfid: 'RFID_SALLE_B205',
          qrCodeData: 'QR_SALLE_B205'
        };
        setFormData(mockRoom);
      }
    } catch (err: any) {
      setErrors({ general: 'Erreur lors du chargement des données de la salle' });
    }
  };

  const handleChange = (field: keyof Salle, value: string | number | string[]) => {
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

  const handleEquipementToggle = (equipement: string) => {
    const currentEquipements = formData.equipements || [];
    const updatedEquipements = currentEquipements.includes(equipement)
      ? currentEquipements.filter(eq => eq !== equipement)
      : [...currentEquipements, equipement];
    
    setFormData(prev => ({
      ...prev,
      equipements: updatedEquipements
    }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.nom?.trim()) {
      newErrors.nom = 'Le nom de la salle est requis';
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
        capacite: formData.capacite,
        description: formData.description?.trim() || undefined,
        etage: formData.etage?.trim() || undefined,
        batiment: formData.batiment?.trim() || undefined,
        type: formData.type?.trim() || undefined,
        equipements: formData.equipements || [],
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informations de base */}
      <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <DoorOpen className="w-5 h-5 mr-2 text-blue-600" />
          Informations de base
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom de la salle <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.nom || ''}
              onChange={(e) => handleChange('nom', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.nom ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="Ex: Salle A104"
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
              Capacité <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formData.capacite || ''}
              onChange={(e) => handleChange('capacite', parseInt(e.target.value) || 0)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none ${
                errors.capacite ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              placeholder="30"
              min="1"
              max="500"
            />
            {errors.capacite && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.capacite}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type de salle
            </label>
            <select
              value={formData.type || ''}
              onChange={(e) => handleChange('type', e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none border-gray-300"
            >
              <option value="">Sélectionner un type</option>
              {typesSalle.map(type => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Capacité actuelle
            </label>
            <div className="flex items-center text-sm text-gray-600">
              <Users className="w-4 h-4 mr-2" />
              {formData.capacite} places maximum
            </div>
          </div>
        </div>
      </div>

      {/* Localisation */}
      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <MapPin className="w-5 h-5 mr-2 text-blue-600" />
          Localisation
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bâtiment
            </label>
            <input
              type="text"
              value={formData.batiment || ''}
              onChange={(e) => handleChange('batiment', e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none border-gray-300"
              placeholder="Ex: Bâtiment A"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Étage
            </label>
            <input
              type="text"
              value={formData.etage || ''}
              onChange={(e) => handleChange('etage', e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none border-gray-300"
              placeholder="Ex: 1er étage"
            />
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-green-50 p-6 rounded-lg border border-green-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Monitor className="w-5 h-5 mr-2 text-blue-600" />
          Description
        </h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description de la salle
          </label>
          <textarea
            value={formData.description || ''}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none border-gray-300 resize-none"
            placeholder="Décrivez la salle, son agencement, son ambiance..."
          />
        </div>
      </div>

      {/* Équipements */}
      <div className="bg-purple-50 p-6 rounded-lg border border-purple-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Wifi className="w-5 h-5 mr-2 text-blue-600" />
          Équipements disponibles
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {equipementsDisponibles.map((equipement) => (
            <label
              key={equipement}
              className="flex items-center space-x-2 cursor-pointer p-3 rounded-lg border border-gray-200 hover:bg-purple-100 transition-colors"
            >
              <input
                type="checkbox"
                checked={formData.equipements?.includes(equipement) || false}
                onChange={() => handleEquipementToggle(equipement)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{equipement}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 text-sm text-gray-600">
          {formData.equipements?.length || 0} équipement(s) sélectionné(s)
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
