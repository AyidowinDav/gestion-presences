import React, { useState, useEffect } from 'react';
import { X, CreditCard, QrCode, BookOpen, Users, Clock, Calendar } from 'lucide-react';

interface Seance {
  id: number;
  date: string;
  heure_debut: string;
  heure_fin: string;
  cours: {
    id: number;
    intitule: string;
    code: string;
    niveau: string;
    semestre: string;
  };
  salle: {
    id: number;
    nom: string;
    code: string;
  };
  presence_count?: number;
  total_students?: number;
}

interface Enseignant {
  id: number;
  nom: string;
  prenom: string;
  grade: string;
  uid_rfid?: string;
  qr_code_data?: string;
  courses?: Array<{
    id: number;
    intitule: string;
    code: string;
    niveau: string;
    semestre: string;
    volumeHoraire?: number;
    masseHoraireEffectuee?: number;
  }>;
  seances?: Seance[];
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

const tabs = [
  { id: 'info', label: 'Informations', icon: Users },
  { id: 'courses', label: 'Cours', icon: BookOpen },
  { id: 'seances', label: 'Séances', icon: Clock },
];

export default function TeacherDetailView({ teacherId, onClose }: TeacherDetailViewProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'courses' | 'seances'>('info');
  const [teacher, setTeacher] = useState<Enseignant | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTeacherDetails = async () => {
      try {
        setLoading(true);
        // Appel API pour récupérer les détails de l'enseignant
        const response = await fetch(`http://127.0.0.1:8000/api/enseignants/${teacherId}`);
        if (!response.ok) {
          throw new Error('Erreur lors du chargement des détails de l\'enseignant');
        }
        const teacherData = await response.json();
        setTeacher(teacherData);
      } catch (err: any) {
        console.error('Erreur lors du chargement des détails:', err);
      } finally {
        setLoading(false);
      }
    };

    loadTeacherDetails();
  }, [teacherId]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-hidden">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
            <span className="ml-3 text-gray-600">Chargement...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-hidden">
          <div className="text-center">
            <p className="text-gray-600">Enseignant non trouvé</p>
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

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{teacher.prenom} {teacher.nom}</h2>
                <p className="text-blue-100">{teacher.grade}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-blue-800 rounded-lg transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="bg-gray-50 border-b border-gray-200">
          <div className="flex space-x-8 px-6">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as 'info' | 'courses' | 'seances')}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Informations personnelles</h3>
                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600">Nom:</span>
                    <span className="ml-2 text-gray-900">{teacher.nom}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600">Prénom:</span>
                    <span className="ml-2 text-gray-900">{teacher.prenom}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <span className="text-gray-600">Grade:</span>
                    <span className="ml-2 text-gray-900">{teacher.grade}</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Identification</h3>
                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <CreditCard className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">Carte RFID:</span>
                    <span className="ml-2 text-gray-900 font-mono">{teacher.uid_rfid || 'Non assigné'}</span>
                  </div>
                  <div className="flex items-center text-sm">
                    <QrCode className="w-4 h-4 mr-2 text-gray-500" />
                    <span className="text-gray-600">QR Code:</span>
                    <span className="ml-2 text-gray-900 font-mono">{teacher.qr_code_data || 'Non assigné'}</span>
                  </div>
                </div>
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
                            {course.masseHoraireEffectuee !== undefined && (
                              <div className="text-sm text-gray-600">
                                <span className="font-medium">Masse horaire effectuée:</span> {course.masseHoraireEffectuee}h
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
                <p className="text-gray-500 text-sm">Aucun cours assigné</p>
              )}
            </div>
          )}

          {activeTab === 'seances' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Séances planifiées</h3>
              {teacher.seances && teacher.seances.length > 0 ? (
                <div className="space-y-3">
                  {teacher.seances.map((seance) => (
                    <div key={seance.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <span className="text-sm font-medium text-gray-900">{seance.date}</span>
                            <Clock className="w-4 h-4 text-gray-500" />
                            <span className="text-sm text-gray-600">
                              {seance.heure_debut} - {seance.heure_fin}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="text-sm">
                              <span className="font-medium text-gray-900">{seance.cours.intitule}</span>
                              <span className="text-gray-600 ml-2">({seance.cours.code})</span>
                            </div>
                            <div className="text-sm text-gray-600">
                              <span className="font-medium">Salle:</span> {seance.salle.nom} ({seance.salle.code})
                            </div>
                            <div className="text-sm text-gray-600">
                              <span className="font-medium">Présence:</span> {seance.presence_count}/{seance.total_students} étudiants
                            </div>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-right">
                            <div className="text-sm text-gray-600">Durée</div>
                            <div className="text-sm font-medium text-gray-900">
                              {(() => {
                                const [startHour, startMin] = seance.heure_debut.split(':').map(Number);
                                const [endHour, endMin] = seance.heure_fin.split(':').map(Number);
                                const startMinutes = startHour * 60 + startMin;
                                const endMinutes = endHour * 60 + endMin;
                                const duration = endMinutes - startMinutes;
                                const hours = Math.floor(duration / 60);
                                const minutes = duration % 60;
                                return `${hours}h${minutes > 0 ? minutes : ''}`;
                              })()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">Aucune séance planifiée</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
