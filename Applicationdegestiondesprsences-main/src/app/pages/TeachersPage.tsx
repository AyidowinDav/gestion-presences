import { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Filter, BookOpen, Eye, AlertCircle, Users } from 'lucide-react';
import apiService from '../services/api';
import Modal from '../components/Modal';
import AddTeacherForm from '../components/forms/AddTeacherForm';
import TeacherDetailView from '../components/TeacherDetailView';
import EditTeacherForm from '../components/forms/EditTeacherForm';

interface Enseignant {
  id: number;
  nom: string;
  prenom: string;
  grade: string;
  uidRfid?: string;
  qrCodeData?: string;
  cours?: Array<{
    id: number;
    intitule: string;
    code: string;
  }>;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Enseignant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(null);
  const [editingTeacherId, setEditingTeacherId] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [teachersData, coursesData] = await Promise.all([
        apiService.getEnseignants(),
        apiService.getCours()
      ]);

      // Associer les cours aux enseignants de manière optimisée
      const courseMap = new Map<number, Array<{ id: number; intitule: string; code: string; enseignant?: { id: number } }>>();
      coursesData.forEach((course: { id: number; intitule: string; code: string; enseignant?: { id: number } }) => {
        if (course.enseignant?.id) {
          const teacherId = course.enseignant.id;
          if (!courseMap.has(teacherId)) {
            courseMap.set(teacherId, []);
          }
          courseMap.get(teacherId)?.push(course);
        }
      });

      const teachersWithCourses = teachersData.map(teacher => ({
        ...teacher,
        courses: courseMap.get(teacher.id) || []
      }));

      setTeachers(teachersWithCourses);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const allGrades = Array.from(new Set(teachers.map(teacher => teacher.grade).filter(Boolean))).sort();

  const filteredTeachers = teachers.filter(teacher => {
    const matchesSearch = teacher.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.prenom.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGrade = !selectedGrade || teacher.grade === selectedGrade;

    return matchesSearch && matchesGrade;
  });

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet enseignant ?')) {
      try {
        await apiService.deleteEnseignant(id);
        setTeachers(teachers.filter(teacher => teacher.id !== id));
      } catch (err: any) {
        setError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddTeacher = () => {
    setShowAddModal(true);
  };

  const handleAddTeacherSubmit = async (data: any) => {
    try {
      await apiService.createEnseignant(data);
      setShowAddModal(false);
      loadData(); // Recharger la liste
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'ajout de l\'enseignant');
    }
  };

  const handleEditTeacher = (id: number) => {
    setEditingTeacherId(id);
  };

  const handleViewTeacher = (id: number) => {
    setSelectedTeacherId(id);
  };

  const handleEditTeacherSubmit = async (data: any) => {
    try {
      await apiService.updateEnseignant(editingTeacherId!, data);
      setEditingTeacherId(null);
      await loadData(); // Recharger la liste
      setError('');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la mise à jour de l\'enseignant');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center bg-white rounded-xl shadow-lg p-8 max-w-sm mx-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-6"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Chargement en cours</h3>
          <p className="text-gray-600 text-sm mb-4">Récupération des données des enseignants...</p>
          <div className="flex items-center justify-center space-x-2">
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce"></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="h-2 w-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center bg-red-50 p-6 rounded-lg border border-red-200">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-700">{error}</p>
          <button
            onClick={loadData}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Enseignants</h1>
          <p className="text-gray-600 mt-1">Liste du corps enseignant</p>
        </div>
        <button
          onClick={handleAddTeacher}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ajouter un enseignant
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-50 rounded-lg">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Enseignants</p>
              <p className="text-2xl font-bold text-gray-900">{teachers.length}</p>
            </div>
          </div>
        </div>


        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 bg-purple-50 rounded-lg">
              <BookOpen className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Cours assignés</p>
              <p className="text-2xl font-bold text-gray-900">
                {teachers.reduce((acc: number, teacher: Enseignant) => acc + (teacher.courses?.length || 0), 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Filtres</h2>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <Filter className="w-4 h-4 mr-2" />
            {showFilters ? 'Masquer' : 'Afficher'}
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Grade
              </label>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Tous les grades</option>
                {allGrades.map(grade => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recherche
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Rechercher par nom ou prénom..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tableau des enseignants */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nom
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Prénom
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Grade
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cours
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTeachers.map((teacher) => (
                <tr key={teacher.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {teacher.nom}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {teacher.prenom}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {teacher.grade}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <div className="max-w-xs">
                      {teacher.courses && teacher.courses.length > 0 ? (
                        <div className="space-y-1">
                          {teacher.courses.map(course => (
                            <div key={course.id} className="text-xs bg-gray-100 rounded px-2 py-1">
                              {course.code} - {course.intitule}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400">Aucun cours</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleViewTeacher(teacher.id)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEditTeacher(teacher.id)}
                        className="text-yellow-600 hover:text-yellow-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(teacher.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTeachers.length === 0 && (
          <div className="text-center py-12">
            <Users className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun enseignant trouvé</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || selectedGrade
                ? 'Essayez de modifier vos filtres'
                : 'Commencez par ajouter des enseignants'}
            </p>
          </div>
        )}
      </div>

      {/* Add Teacher Modal - moved inside space-y-6 container */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter un enseignant"
      >
        <AddTeacherForm
          onSubmit={handleAddTeacherSubmit}
          onCancel={() => setShowAddModal(false)}
        />
      </Modal>

      {/* Teacher Detail View */}
      {selectedTeacherId && (
        <TeacherDetailView
          teacherId={selectedTeacherId}
          onClose={() => setSelectedTeacherId(null)}
        />
      )}

      {/* Edit Teacher Modal */}
      {editingTeacherId && (
        <Modal
          isOpen={true}
          onClose={() => setEditingTeacherId(null)}
          title="Modifier un enseignant"
        >
          <EditTeacherForm
            teacherId={editingTeacherId}
            onSubmit={handleEditTeacherSubmit}
            onCancel={() => setEditingTeacherId(null)}
          />
        </Modal>
      )}
    </div>
  );
}
