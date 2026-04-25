import { useState, useEffect } from 'react';
import { X, DoorOpen, Users, Calendar, Clock, MapPin, CreditCard, QrCode, Monitor, Activity, TrendingUp } from 'lucide-react';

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
  disponibilite?: {
    lundi: boolean[];
    mardi: boolean[];
    mercredi: boolean[];
    jeudi: boolean[];
    vendredi: boolean[];
    samedi: boolean[];
    dimanche: boolean[];
  };
  seances?: Array<{
    id: number;
    date: string;
    heureDebut: string;
    heureFin: string;
    cours: string;
    enseignant: string;
    type: string;
    nombreEtudiants?: number;
  }>;
  statistiques?: {
    totalSeances: number;
    tauxUtilisation: number;
    heuresUtilisees: number;
    capaciteMoyenneUtilisee: number;
    coursParJour: string;
    jourPlusUtilise: string;
    moisPlusUtilise: string;
  };
}

interface RoomDetailViewProps {
  roomId: number;
  onClose: () => void;
}

export default function RoomDetailView({ roomId, onClose }: RoomDetailViewProps) {
  const [room, setRoom] = useState<Salle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'seances' | 'stats'>('info');

  useEffect(() => {
    loadRoomDetails();
  }, [roomId]);

  const loadRoomDetails = async () => {
    try {
      setLoading(true);
      // Simuler le chargement des données détaillées
      // En production, appeler l'API appropriée
      const mockRoom: Salle = {
        id: roomId,
        nom: 'Salle A104',
        capacite: 30,
        uidRfid: 'RFID_SALLE_A104',
        qrCodeData: 'QR_SALLE_A104',
        description: 'Salle de cours moderne équipée de tout le matériel nécessaire pour les cours théoriques et pratiques',
        etage: '1er étage',
        batiment: 'Bâtiment A',
        type: 'Salle de cours',
        equipements: [
          'Projecteur',
          'Tableau blanc interactif',
          'WiFi',
          'Climatisation',
          'Prises électriques',
          'Système audio',
          'Ordinateur'
        ],
        disponibilite: {
          lundi: [true, true, true, true, false, false, false, false, true, true, true, true],
          mardi: [true, true, true, true, false, false, false, false, true, true, true, true],
          mercredi: [true, true, true, true, false, false, false, false, true, true, true, true],
          jeudi: [true, true, true, true, false, false, false, false, true, true, true, true],
          vendredi: [true, true, true, true, false, false, false, false, true, true, true, true],
          samedi: [false, false, false, false, false, false, false, false, false, false, false, false],
          dimanche: [false, false, false, false, false, false, false, false, false, false, false, false]
        },
        seances: [
          {
            id: 1,
            date: '2024-01-15',
            heureDebut: '08:00',
            heureFin: '10:00',
            cours: 'Mathématiques',
            enseignant: 'Prof. Durand',
            type: 'cours',
            nombreEtudiants: 25
          },
          {
            id: 2,
            date: '2024-01-15',
            heureDebut: '10:15',
            heureFin: '12:15',
            cours: 'Algorithmique',
            enseignant: 'Prof. Martin',
            type: 'tp',
            nombreEtudiants: 28
          },
          {
            id: 3,
            date: '2024-01-17',
            heureDebut: '14:00',
            heureFin: '16:00',
            cours: 'Base de données',
            enseignant: 'Prof. Bernard',
            type: 'td',
            nombreEtudiants: 22
          },
          {
            id: 4,
            date: '2024-01-17',
            heureDebut: '16:15',
            heureFin: '18:15',
            cours: 'Réseaux',
            enseignant: 'Prof. Dubois',
            type: 'cours',
            nombreEtudiants: 30
          }
        ],
        statistiques: {
          totalSeances: 156,
          tauxUtilisation: 78.5,
          heuresUtilisees: 468,
          capaciteMoyenneUtilisee: 26.7,
          coursParJour: '3.2',
          jourPlusUtilise: 'Mardi',
          moisPlusUtilise: 'Octobre 2023'
        }
      };

      setRoom(mockRoom);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des détails');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full mx-4">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
            <span className="ml-3 text-gray-600">Chargement...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <p className="text-red-600">{error || 'Salle non trouvée'}</p>
            <button
              onClick={onClose}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'info', label: 'Informations', icon: DoorOpen },
    { id: 'seances', label: 'Séances', icon: Calendar },
    { id: 'stats', label: 'Statistiques', icon: TrendingUp }
  ];

  const hours = ['8h', '9h', '10h', '11h', '12h', '13h', '14h', '15h', '16h', '17h', '18h', '19h'];
  const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden">
        {/* En-tête */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <DoorOpen className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{room.nom}</h2>
                <p className="text-blue-100">Capacité: {room.capacite} places | {room.type}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation par onglets */}
        <div className="bg-gray-50 border-b border-gray-200">
          <div className="flex space-x-8 px-6">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenu */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'info' && (
            <div className="space-y-6">
              {/* Informations générales */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations générales</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <DoorOpen className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Nom:</span>
                    <span className="ml-2 text-gray-900">{room.nom}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Users className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Capacité:</span>
                    <span className="ml-2 text-gray-900">{room.capacite} places</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Monitor className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Type:</span>
                    <span className="ml-2 text-gray-900">{room.type}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <MapPin className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Localisation:</span>
                    <span className="ml-2 text-gray-900">{room.etage} - {room.batiment}</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Description</h3>
                <p className="text-gray-700">{room.description}</p>
              </div>

              {/* Équipements */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Équipements</h3>
                <div className="flex flex-wrap gap-2">
                  {room.equipements?.map((equipement, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                    >
                      {equipement}
                    </span>
                  ))}
                </div>
              </div>

              {/* Identification */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Identification</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <CreditCard className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">RFID:</span>
                    <span className="ml-2 text-gray-900 font-mono">{room.uidRfid || 'Non assigné'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <QrCode className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">QR Code:</span>
                    <span className="ml-2 text-gray-900 font-mono">{room.qrCodeData || 'Non assigné'}</span>
                  </div>
                </div>
              </div>

              {/* Disponibilité */}
              {room.disponibilite && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Disponibilité hebdomadaire</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead>
                        <tr>
                          <th className="px-2 py-1 text-left text-xs font-medium text-gray-500">Jour</th>
                          {hours.map(hour => (
                            <th key={hour} className="px-2 py-1 text-center text-xs font-medium text-gray-500">
                              {hour}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {jours.map((jour, jourIndex) => {
                          const disponibiliteJour = room.disponibilite ? Object.values(room.disponibilite)[jourIndex] : [];
                          return (
                            <tr key={jour}>
                              <td className="px-2 py-1 text-sm font-medium text-gray-900">{jour}</td>
                              {disponibiliteJour.map((disponible, heureIndex) => (
                                <td key={heureIndex} className="px-2 py-1 text-center">
                                  <div
                                    className={`w-4 h-4 rounded ${disponible
                                      ? 'bg-green-500'
                                      : 'bg-red-300'
                                      }`}
                                  />
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 flex items-center space-x-4 text-sm">
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-green-500 rounded mr-2"></div>
                      <span className="text-gray-600">Disponible</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-3 h-3 bg-red-300 rounded mr-2"></div>
                      <span className="text-gray-600">Occupé</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'seances' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Séances programmées</h3>
              {room.seances && room.seances.length > 0 ? (
                <div className="space-y-3">
                  {room.seances.map((seance) => (
                    <div key={seance.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">{seance.cours}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${seance.type === 'cours' ? 'bg-blue-100 text-blue-800' :
                              seance.type === 'tp' ? 'bg-green-100 text-green-800' :
                                'bg-purple-100 text-purple-800'
                              }`}>
                              {seance.type}
                            </span>
                            <span className="ml-2">Prof. {seance.enseignant}</span>
                          </div>
                          {seance.nombreEtudiants && (
                            <div className="text-sm text-gray-600 mt-1">
                              <Users className="w-3 h-3 inline mr-1" />
                              {seance.nombreEtudiants} / {room.capacite} étudiants
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-900">{seance.date}</div>
                          <div className="text-sm text-gray-600">{seance.heureDebut} - {seance.heureFin}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Aucune séance programmée</p>
              )}
            </div>
          )}

          {activeTab === 'stats' && room.statistiques && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Statistiques d'utilisation</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Calendar className="w-8 h-8 text-blue-600" />
                    <div className="ml-3">
                      <p className="text-sm text-blue-600">Total séances</p>
                      <p className="text-2xl font-bold text-blue-900">{room.statistiques.totalSeances}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Activity className="w-8 h-8 text-green-600" />
                    <div className="ml-3">
                      <p className="text-sm text-green-600">Taux d'utilisation</p>
                      <p className="text-2xl font-bold text-green-900">{room.statistiques.tauxUtilisation}%</p>
                    </div>
                  </div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Clock className="w-8 h-8 text-purple-600" />
                    <div className="ml-3">
                      <p className="text-sm text-purple-600">Heures utilisées</p>
                      <p className="text-2xl font-bold text-purple-900">{room.statistiques.heuresUtilisees}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Users className="w-8 h-8 text-orange-600" />
                    <div className="ml-3">
                      <p className="text-sm text-orange-600">Capacité moyenne</p>
                      <p className="text-2xl font-bold text-orange-900">{room.statistiques.capaciteMoyenneUtilisee}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Statistiques détaillées */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Moyenne par jour</h4>
                  <p className="text-lg font-semibold text-gray-700">{room.statistiques.coursParJour} cours</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Jour le plus utilisé</h4>
                  <p className="text-lg font-semibold text-gray-700">{room.statistiques.jourPlusUtilise}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-2">Mois le plus utilisé</h4>
                  <p className="text-lg font-semibold text-gray-700">{room.statistiques.moisPlusUtilise}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
