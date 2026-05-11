import { useMemo } from 'react';
import { Users, GraduationCap, BookOpen, Calendar, TrendingUp, Clock, AlertCircle } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';

export default function DashboardPage() {
  const { data, loading, error } = useAppData();

  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const todaySessions = useMemo(() => {
    return data.sessions
      .filter(s => (s as any).date === today)
      .map(s => {
        const seance = s as any;
        const debut = seance.heureDebut || '';
        const fin = seance.heureFin || '';
        let status = 'upcoming';
        if (currentTime >= debut && currentTime <= fin) status = 'in-progress';
        else if (currentTime > fin) status = 'completed';
        return {
          id: seance.id,
          course: seance.cours || {},
          room: seance.salle || {},
          teacher: seance.cours?.enseignant || {},
          time: debut && fin ? `${debut} - ${fin}` : '',
          status,
        };
      });
  }, [data.sessions, today, currentTime]);

  const statsData = [
    {
      name: 'Total Étudiants',
      value: data.students.length,
      icon: GraduationCap,
      color: 'blue' as const,
    },
    {
      name: 'Total Enseignants',
      value: data.teachers.length,
      icon: Users,
      color: 'green' as const,
    },
    {
      name: 'Cours Actifs',
      value: data.courses.length,
      icon: BookOpen,
      color: 'purple' as const,
    },
    {
      name: "Séances Aujourd'hui",
      value: todaySessions.length,
      icon: Calendar,
      color: 'orange' as const,
    },
  ];

  const bgColor = { blue: 'bg-blue-50', green: 'bg-green-50', purple: 'bg-purple-50', orange: 'bg-orange-50' };
  const iconColor = { blue: 'text-blue-600', green: 'text-green-600', purple: 'text-purple-600', orange: 'text-orange-600' };
  const borderColor = { blue: 'border-blue-100', green: 'border-green-100', purple: 'border-purple-100', orange: 'border-orange-100' };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center">
          <AlertCircle className="w-4 h-4 text-red-500 mr-2 flex-shrink-0" />
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Administrateur</h1>
        <p className="text-gray-600 mt-1">Vue d'ensemble du système de présences</p>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statsData.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.name}
              className={`bg-white rounded-xl shadow-sm border ${borderColor[stat.color]} p-6 hover:shadow-md transition-shadow`}
            >
              <div className="flex items-center justify-between">
                <div className={`p-3 rounded-lg ${bgColor[stat.color]}`}>
                  <Icon className={`w-6 h-6 ${iconColor[stat.color]}`} />
                </div>
                <div className="flex items-center text-sm text-green-600">
                  <TrendingUp className="w-4 h-4 mr-1" />
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {loading ? '—' : stat.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Séances du jour */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-gray-600" />
            Séances du Jour
          </h2>
          {loading ? (
            <p className="text-sm text-gray-400">Chargement...</p>
          ) : todaySessions.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune séance aujourd'hui</p>
          ) : (
            <div className="space-y-3">
              {todaySessions.map((session) => (
                <div key={session.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className="font-medium text-gray-900">{session.course?.intitule || 'Cours sans nom'}</h3>
                      <p className="text-sm text-gray-600">
                        {session.teacher?.prenom} {session.teacher?.nom}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {session.course?.niveau || 'Niveau N/D'}
                        </span>
                        {session.course?.options?.nom && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                            {session.course.options.nom}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      session.status === 'in-progress' ? 'bg-green-100 text-green-800' :
                      session.status === 'upcoming' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {session.status === 'in-progress' ? 'En cours' :
                       session.status === 'upcoming' ? 'À venir' : 'Terminé'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      {session.time}
                    </div>
                    <div className="flex items-center">
                      <BookOpen className="w-4 h-4 mr-1" />
                      {session.room?.nom || 'Salle N/D'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Résumé rapide */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-gray-600" />
            Résumé
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <span className="text-sm text-blue-700 font-medium">Étudiants actifs</span>
              <span className="text-lg font-bold text-blue-900">
                {loading ? '—' : data.students.filter(s => (s as any).statut?.toLowerCase() === 'actif').length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-green-700 font-medium">Total séances planifiées</span>
              <span className="text-lg font-bold text-green-900">
                {loading ? '—' : data.sessions.length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
              <span className="text-sm text-purple-700 font-medium">Filières</span>
              <span className="text-lg font-bold text-purple-900">
                {loading ? '—' : data.filieres.length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
              <span className="text-sm text-orange-700 font-medium">Salles disponibles</span>
              <span className="text-lg font-bold text-orange-900">
                {loading ? '—' : data.rooms.length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
