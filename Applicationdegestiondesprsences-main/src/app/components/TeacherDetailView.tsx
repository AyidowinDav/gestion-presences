import { useState, useEffect } from 'react';
import { X, Mail, Phone, Calendar, BookOpen, Users, Clock, MapPin, Award, User, QrCode, CreditCard } from 'lucide-react';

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
  diplomes?: Array<{
    libelle: string;
    annee: string;
    etablissement: string;
  }>;
  courses?: Array<{
    id: number;
    intitule: string;
    code: string;
    niveau: string;
    semestre: string;
    volumeHoraire?: number;
  }>;
  seances?: Array<{
    id: number;
    date: string;
    heureDebut: string;
    heureFin: string;
    salle: string;
    cours: string;
    type: string;
  }>;
  statistiques?: {
    totalCours: number;
    totalSeances: number;
    totalHeures: number;
    moyennePresence?: number;
  };
}

interface TeacherDetailViewProps {
  teacherId: number;
  onClose: () => void;
}

export default function TeacherDetailView({ teacherId, onClose }: TeacherDetailViewProps) {
  const [teacher, setTeacher] = useState<Enseignant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'courses' | 'seances' | 'stats'>('info');

  useEffect(() => {
    loadTeacherDetails();
  }, [teacherId]);

  const loadTeacherDetails = async () => {
    try {
      setLoading(true);
      // Simuler le chargement des données détaillées
      // En production, appeler l'API appropriée
      const mockTeacher: Enseignant = {
        id: teacherId,
        nom: 'Dupont',
        prenom: 'Jean',
        grade: 'Professeur',
        uidRfid: 'RFID123456789',
        qrCodeData: 'QR123456789',
        email: 'jean.dupont@university.edu',
        telephone: '+33 6 12 34 56 78',
        dateNaissance: '1975-03-15',
        lieuNaissance: 'Paris',
        adresse: '123 Rue de l\'Université, 75005 Paris',
        specialite: 'Intelligence Artificielle et Machine Learning',
        experience: 15,
        diplomes: [
          {
            libelle: 'Doctorat en Informatique',
            annee: '2008',
            etablissement: 'Université Paris-Saclay'
          },
          {
            libelle: 'Master Recherche en IA',
            annee: '2005',
            etablissement: 'École Polytechnique'
          },
          {
            libelle: 'Licence Informatique',
            annee: '2003',
            etablissement: 'Université Pierre et Marie Curie'
          }
        ],
        courses: [
          {
            id: 1,
            intitule: 'Intelligence Artificielle',
            code: 'IA101',
            niveau: 'Master 1',
            semestre: 'S1',
            volumeHoraire: 45
          },
          {
            id: 2,
            intitule: 'Machine Learning',
            code: 'ML201',
            niveau: 'Master 2',
            semestre: 'S2',
            volumeHoraire: 60
          },
          {
            id: 3,
            intitule: 'Réseaux de Neurones',
            code: 'RN301',
            niveau: 'Master 2',
            semestre: 'S1',
            volumeHoraire: 30
          }
        ],
        seances: [
          {
            id: 1,
            date: '2024-01-15',
            heureDebut: '09:00',
            heureFin: '11:00',
            salle: 'A101',
            cours: 'IA101',
            type: 'cours'
          },
          {
            id: 2,
            date: '2024-01-17',
            heureDebut: '14:00',
            heureFin: '16:00',
            salle: 'B205',
            cours: 'ML201',
            type: 'tp'
          },
          {
            id: 3,
            date: '2024-01-19',
            heureDebut: '10:00',
            heureFin: '12:00',
            salle: 'C301',
            cours: 'RN301',
            type: 'td'
          }
        ],
        statistiques: {
          totalCours: 3,
          totalSeances: 12,
          totalHeures: 135,
          moyennePresence: 87.5
        }
      };

      setTeacher(mockTeacher);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des détails');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Chargement...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !teacher) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="text-center">
            <p className="text-red-600">{error || 'Enseignant non trouvé'}</p>
            <button
              onClick={onClose}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'info', label: 'Informations', icon: User },
    { id: 'courses', label: 'Cours', icon: BookOpen },
    { id: 'seances', label: 'Séances', icon: Calendar },
    { id: 'stats', label: 'Statistiques', icon: Award }
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* En-tête */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{teacher.prenom} {teacher.nom}</h2>
                <p className="text-blue-100">{teacher.grade}</p>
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
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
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
              {/* Informations personnelles */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Informations personnelles</h3>
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <Mail className="w-4 h-4 mr-2 text-gray-500" />
                      <span className="text-gray-600">Email:</span>
                      <span className="ml-2 text-gray-900">{teacher.email || 'Non renseigné'}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <Phone className="w-4 h-4 mr-2 text-gray-500" />
                      <span className="text-gray-600">Téléphone:</span>
                      <span className="ml-2 text-gray-900">{teacher.telephone || 'Non renseigné'}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <Calendar className="w-4 h-4 mr-2 text-gray-500" />
                      <span className="text-gray-600">Date de naissance:</span>
                      <span className="ml-2 text-gray-900">{teacher.dateNaissance || 'Non renseigné'}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <MapPin className="w-4 h-4 mr-2 text-gray-500" />
                      <span className="text-gray-600">Lieu de naissance:</span>
                      <span className="ml-2 text-gray-900">{teacher.lieuNaissance || 'Non renseigné'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-3">Identification</h3>
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <CreditCard className="w-4 h-4 mr-2 text-gray-500" />
                      <span className="text-gray-600">Carte RFID:</span>
                      <span className="ml-2 text-gray-900 font-mono">{teacher.uidRfid || 'Non assigné'}</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <QrCode className="w-4 h-4 mr-2 text-gray-500" />
                      <span className="text-gray-600">QR Code:</span>
                      <span className="ml-2 text-gray-900 font-mono">{teacher.qrCodeData || 'Non assigné'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Professionnel */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations professionnelles</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <Award className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Spécialité:</span>
                    <span className="ml-2 text-gray-900">{teacher.specialite || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Clock className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Expérience:</span>
                    <span className="ml-2 text-gray-900">{teacher.experience || 0} ans</span>
                  </div>
                </div>
              </div>

              {/* Diplômes */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Diplômes</h3>
                {teacher.diplomes && teacher.diplomes.length > 0 ? (
                  <div className="space-y-3">
                    {teacher.diplomes.map((diplome, index) => (
                      <div key={index} className="bg-white p-3 rounded border border-gray-200">
                        <div className="font-medium text-gray-900">{diplome.libelle}</div>
                        <div className="text-sm text-gray-600">{diplome.etablissement} - {diplome.annee}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">Aucun diplôme enregistré</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Cours assignés</h3>
              {teacher.courses && teacher.courses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {teacher.courses.map((course) => (
                    <div key={course.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900">{course.intitule}</h4>
                          <p className="text-sm text-gray-600">{course.code}</p>
                          <div className="mt-2 space-y-1">
                            <div className="text-sm text-gray-600">
                              <span className="font-medium">Niveau:</span> {course.niveau}
                            </div>
                            <div className="text-sm text-gray-600">
                              <span className="font-medium">Semestre:</span> {course.semestre}
                            </div>
                            {course.volumeHoraire && (
                              <div className="text-sm text-gray-600">
                                <span className="font-medium">Volume horaire:</span> {course.volumeHoraire}h
                              </div>
                            )}
                          </div>
                        </div>
                        <BookOpen className="w-5 h-5 text-blue-600" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Aucun cours assigné</p>
              )}
            </div>
          )}

          {activeTab === 'seances' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Séances programmées</h3>
              {teacher.seances && teacher.seances.length > 0 ? (
                <div className="space-y-3">
                  {teacher.seances.map((seance) => (
                    <div key={seance.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">{seance.cours}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              {seance.type}
                            </span>
                            <span className="ml-2">{seance.salle}</span>
                          </div>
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

          {activeTab === 'stats' && teacher.statistiques && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Statistiques</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <BookOpen className="w-8 h-8 text-blue-600" />
                    <div className="ml-3">
                      <p className="text-sm text-blue-600">Total cours</p>
                      <p className="text-2xl font-bold text-blue-900">{teacher.statistiques.totalCours}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Calendar className="w-8 h-8 text-green-600" />
                    <div className="ml-3">
                      <p className="text-sm text-green-600">Total séances</p>
                      <p className="text-2xl font-bold text-green-900">{teacher.statistiques.totalSeances}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Clock className="w-8 h-8 text-purple-600" />
                    <div className="ml-3">
                      <p className="text-sm text-purple-600">Total heures</p>
                      <p className="text-2xl font-bold text-purple-900">{teacher.statistiques.totalHeures}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Users className="w-8 h-8 text-orange-600" />
                    <div className="ml-3">
                      <p className="text-sm text-orange-600">Présence moyenne</p>
                      <p className="text-2xl font-bold text-orange-900">
                        {teacher.statistiques.moyennePresence ? `${teacher.statistiques.moyennePresence}%` : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
