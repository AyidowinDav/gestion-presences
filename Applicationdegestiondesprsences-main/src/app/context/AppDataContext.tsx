import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import apiService, { Etudiant, Enseignant, Salle, Cours, Seance, Filiere, Option } from '../services/api';

interface AppData {
  students: Etudiant[];
  teachers: Enseignant[];
  rooms: Salle[];
  courses: Cours[];
  sessions: Seance[];
  filieres: Filiere[];
  options: Option[];
}

interface AppDataContextType {
  data: AppData;
  loading: boolean;
  error: string;
  refreshAll: () => Promise<void>;
  refreshStudents: () => Promise<void>;
  refreshTeachers: () => Promise<void>;
  refreshRooms: () => Promise<void>;
  refreshCourses: () => Promise<void>;
  refreshSessions: () => Promise<void>;
  refreshFilieres: () => Promise<void>;
}

const initialData: AppData = {
  students: [],
  teachers: [],
  rooms: [],
  courses: [],
  sessions: [],
  filieres: [],
  options: [],
};

const AppDataContext = createContext<AppDataContextType>({
  data: initialData,
  loading: true,
  error: '',
  refreshAll: async () => {},
  refreshStudents: async () => {},
  refreshTeachers: async () => {},
  refreshRooms: async () => {},
  refreshCourses: async () => {},
  refreshSessions: async () => {},
  refreshFilieres: async () => {},
});

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [students, teachers, rooms, courses, sessions, filieres, options] = await Promise.all([
        apiService.getEtudiants(),
        apiService.getEnseignants(),
        apiService.getSalles(),
        apiService.getCours(),
        apiService.getSeances(),
        apiService.getFilieres(),
        apiService.getOptions(),
      ]);
      setData({ students, teachers, rooms, courses, sessions, filieres, options });
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshStudents = useCallback(async () => {
    try {
      const students = await apiService.getEtudiants();
      setData(prev => ({ ...prev, students }));
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des étudiants');
    }
  }, []);

  const refreshTeachers = useCallback(async () => {
    try {
      const teachers = await apiService.getEnseignants();
      setData(prev => ({ ...prev, teachers }));
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des enseignants');
    }
  }, []);

  const refreshRooms = useCallback(async () => {
    try {
      const rooms = await apiService.getSalles();
      setData(prev => ({ ...prev, rooms }));
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des salles');
    }
  }, []);

  const refreshCourses = useCallback(async () => {
    try {
      const courses = await apiService.getCours();
      setData(prev => ({ ...prev, courses }));
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des cours');
    }
  }, []);

  const refreshSessions = useCallback(async () => {
    try {
      const sessions = await apiService.getSeances();
      setData(prev => ({ ...prev, sessions }));
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des séances');
    }
  }, []);

  const refreshFilieres = useCallback(async () => {
    try {
      const [filieres, options] = await Promise.all([
        apiService.getFilieres(),
        apiService.getOptions(),
      ]);
      setData(prev => ({ ...prev, filieres, options }));
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des filières');
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return (
    <AppDataContext.Provider value={{
      data,
      loading,
      error,
      refreshAll,
      refreshStudents,
      refreshTeachers,
      refreshRooms,
      refreshCourses,
      refreshSessions,
      refreshFilieres,
    }}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  return useContext(AppDataContext);
}



