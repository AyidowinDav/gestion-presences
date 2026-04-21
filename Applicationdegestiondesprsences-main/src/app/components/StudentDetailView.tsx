import { useState, useEffect } from 'react';
import { X, Mail, Phone, Calendar, BookOpen, Users, Clock, MapPin, Award, User, QrCode, CreditCard, GraduationCap } from 'lucide-react';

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
  cours?: Array<{
    id: number;
    intitule: string;
    code: string;
    niveau: string;
    semestre: string;
    volumeHoraire?: number;
    enseignant?: string;
  }>;
  seances?: Array<{
    id: number;
    date: string;
    heureDebut: string;
    heureFin: string;
    salle: string;
    cours: string;
    type: string;
    presence?: boolean;
  }>;
  statistiques?: {
    totalCours: number;
    totalSeances: number;
    totalHeures: number;
    presenceMoyenne?: number;
    retardMoyenne?: number;
    absences?: number;
  };
}

interface StudentDetailViewProps {
  studentId: number;
  onClose: () => void;
}

export default function StudentDetailView({ studentId, onClose }: StudentDetailViewProps) {
  const [student, setStudent] = useState<Etudiant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'courses' | 'seances' | 'stats'>('info');

  useEffect(() => {
    loadStudentDetails();
  }, [studentId]);

  const loadStudentDetails = async () => {
    try {
      setLoading(true);
      // Simuler le chargement des données détaillées
      // En production, appeler l'API appropriée
      const mockStudent: Etudiant = {
        id: studentId,
        matricule: '2024001',
        nom: 'Martin',
        prenom: 'Sophie',
        niveau: 'M2',
        statut: 'Actif',
        uidRfid: 'RFID987654321',
        qrCodeData: 'QR987654321',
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
        cours: [
          {
            id: 1,
            intitule: 'Intelligence Artificielle',
            code: 'IA101',
            niveau: 'M2',
            semestre: 'S1',
            volumeHoraire: 45,
            enseignant: 'Prof. Dupont'
          },
          {
            id: 2,
            intitule: 'Machine Learning',
            code: 'ML201',
            niveau: 'M2',
            semestre: 'S1',
            volumeHoraire: 60,
            enseignant: 'Prof. Martin'
          },
          {
            id: 3,
            intitule: 'Réseaux de Neurones',
            code: 'RN301',
            niveau: 'M2',
            semestre: 'S2',
            volumeHoraire: 30,
            enseignant: 'Prof. Bernard'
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
            type: 'cours',
            presence: true
          },
          {
            id: 2,
            date: '2024-01-17',
            heureDebut: '14:00',
            heureFin: '16:00',
            salle: 'B205',
            cours: 'ML201',
            type: 'tp',
            presence: true
          },
          {
            id: 3,
            date: '2024-01-19',
            heureDebut: '10:00',
            heureFin: '12:00',
            salle: 'C301',
            cours: 'RN301',
            type: 'td',
            presence: false
          }
        ],
        statistiques: {
          totalCours: 3,
          totalSeances: 24,
          totalHeures: 135,
          presenceMoyenne: 83.3,
          retardMoyenne: 8.7,
          absences: 4
        }
      };

      setStudent(mockStudent);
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

  if (error || !student) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="text-center">
            <p className="text-red-600">{error || 'Étudiant non trouvé'}</p>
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
        <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <GraduationCap className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{student.prenom} {student.nom}</h2>
                <p className="text-green-100">Matricule: {student.matricule} | {student.niveau} | {student.statut}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-green-800 rounded-lg transition-colors"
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
                      ? 'border-green-600 text-green-600'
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
              {/* Informations académiques */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations académiques</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <GraduationCap className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Filière:</span>
                    <span className="ml-2 text-gray-900">{student.filiere?.nom || 'Non assignée'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <BookOpen className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Option:</span>
                    <span className="ml-2 text-gray-900">{student.option?.nom || 'Non assignée'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Award className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Niveau:</span>
                    <span className="ml-2 text-gray-900">{student.niveau}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Users className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Statut:</span>
                    <span className="ml-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        student.statut === 'Actif' 
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {student.statut}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Informations personnelles */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations personnelles</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <Mail className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Email:</span>
                    <span className="ml-2 text-gray-900">{student.email || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Phone className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Téléphone:</span>
                    <span className="ml-2 text-gray-900">{student.telephone || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <Calendar className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Date de naissance:</span>
                    <span className="ml-2 text-gray-900">{student.dateNaissance || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <MapPin className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Lieu de naissance:</span>
                    <span className="ml-2 text-gray-900">{student.lieuNaissance || 'Non renseigné'}</span>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-start text-sm">
                    <MapPin className="w-4 h-4 mr-2 text-gray-500 mt-1" />
                    <span className="text-gray-600">Adresse:</span>
                    <span className="ml-2 text-gray-900">{student.adresse || 'Non renseignée'}</span>
                  </div>
                </div>
              </div>

              {/* Identification */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Identification</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <CreditCard className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Carte RFID:</span>
                    <span className="ml-2 text-gray-900 font-mono">{student.uidRfid || 'Non assigné'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <QrCode className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">QR Code:</span>
                    <span className="ml-2 text-gray-900 font-mono">{student.qrCodeData || 'Non assigné'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'courses' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Cours inscrits</h3>
              {student.cours && student.cours.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {student.cours.map((course) => (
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
                            <div className="text-sm text-gray-600">
                              <span className="font-medium">Enseignant:</span> {course.enseignant || 'Non assigné'}
                            </div>
                            {course.volumeHoraire && (
                              <div className="text-sm text-gray-600">
                                <span className="font-medium">Volume horaire:</span> {course.volumeHoraire}h
                              </div>
                            )}
                          </div>
                        </div>
                        <BookOpen className="w-5 h-5 text-green-600" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">Aucun cours inscrit</p>
              )}
            </div>
          )}

          {activeTab === 'seances' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Séances programmées</h3>
              {student.seances && student.seances.length > 0 ? (
                <div className="space-y-3">
                  {student.seances.map((seance) => (
                    <div key={seance.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">{seance.cours}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                              seance.type === 'cours' ? 'bg-blue-100 text-blue-800' :
                              seance.type === 'tp' ? 'bg-green-100 text-green-800' :
                              'bg-purple-100 text-purple-800'
                            }`}>
                              {seance.type}
                            </span>
                            <span className="ml-2">{seance.salle}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-900">{seance.date}</div>
                          <div className="text-sm text-gray-600">{seance.heureDebut} - {seance.heureFin}</div>
                          {seance.presence !== undefined && (
                            <div className="mt-1">
                              <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                                seance.presence 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {seance.presence ? 'Présent' : 'Absent'}
                              </span>
                            </div>
                          )}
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

          {activeTab === 'stats' && student.statistiques && (
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900">Statistiques</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <BookOpen className="w-8 h-8 text-green-600" />
                    <div className="ml-3">
                      <p className="text-sm text-green-600">Total cours</p>
                      <p className="text-2xl font-bold text-green-900">{student.statistiques.totalCours}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Calendar className="w-8 h-8 text-blue-600" />
                    <div className="ml-3">
                      <p className="text-sm text-blue-600">Total séances</p>
                      <p className="text-2xl font-bold text-blue-900">{student.statistiques.totalSeances}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Clock className="w-8 h-8 text-purple-600" />
                    <div className="ml-3">
                      <p className="text-sm text-purple-600">Total heures</p>
                      <p className="text-2xl font-bold text-purple-900">{student.statistiques.totalHeures}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Users className="w-8 h-8 text-orange-600" />
                    <div className="ml-3">
                      <p className="text-sm text-orange-600">Présence moyenne</p>
                      <p className="text-2xl font-bold text-orange-900">
                        {student.statistiques.presenceMoyenne ? `${student.statistiques.presenceMoyenne}%` : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Statistiques détaillées */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <X className="w-8 h-8 text-red-600" />
                    <div className="ml-3">
                      <p className="text-sm text-red-600">Absences</p>
                      <p className="text-2xl font-bold text-red-900">{student.statistiques.absences || 0}</p>
                    </div>
                  </div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Clock className="w-8 h-8 text-yellow-600" />
                    <div className="ml-3">
                      <p className="text-sm text-yellow-600">Retard moyen</p>
                      <p className="text-2xl font-bold text-yellow-900">
                        {student.statistiques.retardMoyenne ? `${student.statistiques.retardMoyenne}%` : 'N/A'}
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
