import { useMemo, useState } from 'react';
import { Users, GraduationCap, BookOpen, Calendar, TrendingUp, Clock, AlertCircle, Filter, PieChart, Activity, UserCheck, Timer, UserX } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';

export default function DashboardPage() {
  const { data, loading, error } = useAppData();
  const [filterFiliere, setFilterFiliere] = useState('');
  const [filterNiveau, setFilterNiveau] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const getHours = (start: string, end: string) => {
    if (!start || !end) return 0;
    const [h1, m1] = start.split(':').map(Number);
    const [h2, m2] = end.split(':').map(Number);
    return (h2 * 60 + m2 - (h1 * 60 + m1)) / 60;
  };

  // Séances filtrées et enrichies
  const filteredSessions = useMemo(() => {
    let sessions = data.sessions.filter(s => (s as any).date === today);

    if (filterFiliere) {
      sessions = sessions.filter(s => (s as any).cours?.filiere?.nom === filterFiliere);
    }
    if (filterNiveau) {
      sessions = sessions.filter(s => (s as any).cours?.niveau === filterNiveau);
    }

    return sessions.map(s => {
        const seance = s as any;
        const debut = seance.heureDebut || '';
        const fin = seance.heureFin || '';
        let status = 'upcoming';

        if (seance.statut === 'annulee' || seance.enseignant_absent) status = 'cancelled';
        else if (currentTime >= debut && currentTime <= fin) status = 'in-progress';
        else if (currentTime > fin) status = 'completed';
        return {
          id: seance.id,
          course: seance.cours || {},
          room: seance.salle || {},
          teacher: seance.cours?.enseignant || {},
          time: debut && fin ? `${debut} - ${fin}` : '',
          status,
          // Ces données devraient idéalement venir de l'API
          presentCount: seance.presentCount ?? 0,
          totalExpected: seance.totalExpected ?? 30,
          attendanceRate: seance.totalExpected > 0 ? Math.round((seance.presentCount / seance.totalExpected) * 100) : 0
        };
      });
  }, [data.sessions, today, currentTime, filterFiliere, filterNiveau]);

  // Statistiques par filière pour le directeur
  const filiereStats = useMemo(() => {
    const stats: Record<string, { total: number, present: number }> = {};
    filteredSessions.forEach(s => {
      const name = s.course.filiere?.nom || 'Général';
      if (!stats[name]) stats[name] = { total: 0, present: 0 };
      stats[name].total += s.totalExpected;
      stats[name].present += s.presentCount;
    });
    return Object.entries(stats).map(([name, d]) => ({
      name,
      rate: d.total > 0 ? Math.round((d.present / d.total) * 100) : 0
    })).sort((a, b) => b.rate - a.rate);
  }, [filteredSessions]);

  const globalRate = useMemo(() => {
    const total = filteredSessions.reduce((acc, s) => acc + s.totalExpected, 0);
    const present = filteredSessions.reduce((acc, s) => acc + s.presentCount, 0);
    return total > 0 ? Math.round((present / total) * 100) : 0;
  }, [filteredSessions]);

  // Statistiques hebdomadaires (Calculées sur les 7 derniers jours)
  const weeklyStats = useMemo(() => {
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);
    const weekSessions = data.sessions.filter(s => new Date((s as any).date) >= lastWeek);

    let totalExpected = 0;
    let totalPresent = 0;
    let totalLate = 0;
    let teacherLate = 0;
    let totalActualHours = 0;
    let totalScheduledHours = 0;

    weekSessions.forEach((s: any) => {
      // On n'inclut pas les séances annulées dans les statistiques de présence/retard
      if (s.statut === 'annulee' || s.enseignant_absent) return;

      totalExpected += s.totalExpected ?? 30;
      totalPresent += s.presentCount ?? 0;
      totalLate += s.lateCount ?? 0; // Supposons que l'API renvoie ces compteurs

      totalScheduledHours += getHours(s.heureDebut, s.heureFin);
      if (s.profHeureEntree && s.profHeureSortie) {
        totalActualHours += getHours(s.profHeureEntree, s.profHeureSortie);
      }

      if (s.teacherLate || (s.profHeureEntree && s.profHeureEntree > s.heureDebut)) teacherLate++;
    });

    const absenceRate = totalExpected > 0 ? Math.round(((totalExpected - totalPresent) / totalExpected) * 100) : 0;
    const studentLateRate = totalPresent > 0 ? Math.round((totalLate / totalPresent) * 100) : 0;
    const teacherLateRate = weekSessions.length > 0 ? Math.round((teacherLate / weekSessions.length) * 100) : 0;
    const teachingCompletionRate = totalScheduledHours > 0 ? Math.round((totalActualHours / totalScheduledHours) * 100) : 0;

    return {
      absence: absenceRate,
      studentLate: studentLateRate,
      teacherLate: teacherLateRate,
      teachingHoursRate: teachingCompletionRate
    };
  }, [data.sessions]);

  // Calcul des cours réellement actifs (qui ont des séances aujourd'hui ou dans le futur)
  const activeCoursesCount = useMemo(() => {
    const activeIds = new Set(data.sessions.filter(s => (s as any).date >= today).map(s => (s as any).cours?.id));
    return activeIds.size;
  }, [data.sessions, today]);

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
      value: activeCoursesCount,
      icon: BookOpen,
      color: 'purple' as const,
    },
    {
      name: "Séances Aujourd'hui",
      value: filteredSessions.length,
      icon: Calendar,
      color: 'orange' as const,
    },
  ];

  const bgColor = { blue: 'bg-gray-50', green: 'bg-gray-50', purple: 'bg-gray-50', orange: 'bg-gray-50' };
  const iconColor = { blue: 'text-slate-700', green: 'text-slate-700', purple: 'text-slate-700', orange: 'text-slate-700' };
  const borderColor = { blue: 'border-gray-100', green: 'border-gray-100', purple: 'border-gray-100', orange: 'border-gray-100' };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex items-center">
          <AlertCircle className="w-4 h-4 text-slate-500 mr-2 flex-shrink-0" />
          <p className="text-slate-700 text-sm">{error}</p>
        </div>
      )}

      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Administrateur</h1>
        <p className="text-gray-600 mt-1">Vue d'ensemble du système de présences</p>
      </div>

      {/* Barre de Filtres Rapides */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-wrap gap-4 items-center">
        <div className="flex items-center text-gray-700 font-medium">
          <Filter className="w-4 h-4 mr-2" /> Pilotage :
        </div>
        <select
          value={filterFiliere}
          onChange={(e) => setFilterFiliere(e.target.value)}
          className="text-sm border-gray-300 rounded-lg focus:ring-slate-400 focus:border-slate-400"
        >
          <option value="">Toutes les filières</option>
          {Array.from(new Set(data.filieres.map(f => f.nom))).map(f => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <select
          value={filterNiveau}
          onChange={(e) => setFilterNiveau(e.target.value)}
          className="text-sm border-gray-300 rounded-lg focus:ring-slate-400 focus:border-slate-400"
        >
          <option value="">Tous les niveaux</option>
          {['L1', 'L2', 'L3', 'M1', 'M2'].map(n => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        {(filterFiliere || filterNiveau) && (
          <button onClick={() => {setFilterFiliere(''); setFilterNiveau('');}} className="text-sm text-slate-700 hover:underline">
            Effacer les filtres
          </button>
        )}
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
                <div className="flex items-center text-sm text-slate-700">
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
          ) : filteredSessions.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune séance aujourd'hui</p>
          ) : (
            <div className="space-y-3">
              {filteredSessions.map((session) => (
                <div key={session.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className="font-medium text-gray-900">{session.course?.intitule || 'Cours sans nom'}</h3>
                      <p className="text-sm text-gray-600">
                        {session.teacher?.prenom} {session.teacher?.nom}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs bg-gray-100 text-slate-800 px-2 py-1 rounded">
                          {session.course?.niveau || 'Niveau N/D'}
                        </span>
                        {session.course?.options?.nom && (
                          <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded">
                            {session.course.options.nom}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      session.status === 'in-progress' ? 'bg-gray-100 text-slate-800' :
                      session.status === 'upcoming' ? 'bg-slate-100 text-slate-700' :
                      session.status === 'cancelled' ? 'bg-red-50 text-red-700 border border-red-200' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {session.status === 'in-progress' ? 'En cours' :
                       session.status === 'upcoming' ? 'À venir' :
                       session.status === 'cancelled' ? 'Annulée (Prof. Absent)' : 'Terminé'}
                    </span>
                  </div>

                  {/* Barre de présence live */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-500">Taux de présence : {session.attendanceRate}%</span>
                      <span className="font-medium">{session.presentCount} / {session.totalExpected}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${session.attendanceRate > 70 ? 'bg-gray-500' : session.attendanceRate > 40 ? 'bg-slate-400' : 'bg-gray-500'}`}
                        style={{ width: `${session.attendanceRate}%` }}
                      ></div>
                    </div>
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

        {/* Analyse de Performance Hebdomadaire */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
              <Activity className="w-5 h-5 mr-2 text-slate-700" />
              Analyse Performance (7j)
            </h2>

            <div className="space-y-8">
              {/* Taux d'absence */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <div className="flex items-center text-sm font-medium text-gray-700">
                    <UserX className="w-4 h-4 mr-2 text-slate-500" />
                    Absences Étudiants
                  </div>
                  <span className="text-lg font-bold text-slate-700">{weeklyStats.absence}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className="bg-gray-500 h-2.5 rounded-full" style={{ width: `${weeklyStats.absence}%` }}></div>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">Étudiants manquant à l'appel par rapport aux inscrits.</p>
              </div>

              {/* Retard Étudiants */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <div className="flex items-center text-sm font-medium text-gray-700">
                    <Timer className="w-4 h-4 mr-2 text-slate-500" />
                    Retards Étudiants
                  </div>
                  <span className="text-lg font-bold text-slate-600">{weeklyStats.studentLate}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className="bg-slate-400 h-2.5 rounded-full" style={{ width: `${weeklyStats.studentLate}%` }}></div>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">Étudiants arrivés plus de 5min après le début du cours.</p>
              </div>

              {/* Retard Professeurs */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <div className="flex items-center text-sm font-medium text-gray-700">
                    <GraduationCap className="w-4 h-4 mr-2 text-slate-600" />
                    Ponctualité Professeurs
                  </div>
                  <span className="text-lg font-bold text-slate-700">{weeklyStats.teacherLate}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className="bg-slate-900 h-2.5 rounded-full" style={{ width: `${weeklyStats.teacherLate}%` }}></div>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">Séances dont le badge prof a été scanné après l'heure prévue.</p>
              </div>

              {/* Consommation Volume Horaire */}
              <div>
                <div className="flex justify-between items-end mb-2">
                  <div className="flex items-center text-sm font-medium text-gray-700">
                    <Activity className="w-4 h-4 mr-2 text-slate-500" />
                    Volume Horaire Effectué
                  </div>
                  <span className="text-lg font-bold text-slate-700">{weeklyStats.teachingHoursRate}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${weeklyStats.teachingHoursRate}%` }}></div>
                </div>
                <p className="text-xs text-gray-500 mt-1.5">Ratio entre les heures de présence réelle du prof et les heures prévues.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
