import { useState } from 'react';
import { Search, Plus, Edit, Trash2, Filter, BookOpen, Eye, AlertCircle } from 'lucide-react';
import apiService, { Option } from '../services/api';
import Modal from '../components/Modal';
import AddCourseForm from '../components/forms/AddCourseForm';
import CourseDetailView from '../components/CourseDetailView';
import EditCourseForm from '../components/forms/EditCourseForm';
import { useAppData } from '../context/AppDataContext';

const niveaux = ['L1', 'L2', 'L3', 'M1', 'M2'];
const semestres = [1, 2, 3, 4, 5, 6];

export default function CoursesPage() {
  const { data, loading, error: contextError, refreshCourses, refreshTeachers } = useAppData();
  const courses = data.courses;
  const filieres = data.filieres;
  const options = data.options;
  const enseignants = data.teachers;
  const [localError, setLocalError] = useState('');
  const error = localError || contextError;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFiliere, setSelectedFiliere] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [selectedNiveau, setSelectedNiveau] = useState('');
  const [selectedSemestre, setSelectedSemestre] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);

  const loadData = () => { setLocalError(''); refreshAll(); };

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.intitule.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (course.enseignant?.nom || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFiliere = !selectedFiliere || (course.filieres || []).some(f => f.nom === selectedFiliere);
    const matchesOption = !selectedOption || (course.options || []).some(o => o.nom === selectedOption);
    const matchesNiveau = !selectedNiveau || course.niveau === selectedNiveau;
    const matchesSemestre = !selectedSemestre || course.semestre === parseInt(selectedSemestre);
    return matchesSearch && matchesFiliere && matchesOption && matchesNiveau && matchesSemestre;
  });

  const refreshAll = async () => { await Promise.all([refreshCourses(), refreshTeachers()]); };

  const handleDelete = async (id: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce cours ?')) {
      try {
        await apiService.deleteCours(id);
        await refreshAll();
      } catch (err: any) {
        setLocalError(err.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleAddCourseSubmit = async (data: any) => {
    try {
      await apiService.createCours(data);
      await refreshAll();
      setShowAddModal(false);
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de l\'ajout du cours');
    }
  };

  const handleEditCourseSubmit = async (data: any) => {
    try {
      await apiService.updateCours(editingCourseId!, data);
      setEditingCourseId(null);
      setLocalError('');
      await refreshAll();
    } catch (err: any) {
      setLocalError(err.message || 'Erreur lors de la mise à jour du cours');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-slate-500 mr-2 flex-shrink-0" />
            <p className="text-slate-700 text-sm">{error}</p>
          </div>
          <button onClick={loadData} className="ml-4 px-3 py-1 bg-slate-900 text-white text-sm rounded hover:bg-slate-800">
            Réessayer
          </button>
        </div>
      )}
      {/* En-tête */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Cours</h1>
          <p className="text-gray-600 mt-1">Catalogue des cours proposés</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800"
        >
          <Plus className="w-5 h-5 mr-2" />
          Ajouter un cours
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 bg-gray-50 rounded-lg">
              <BookOpen className="w-6 h-6 text-slate-700" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Cours</p>
              <p className="text-2xl font-bold text-gray-900">{courses.length}</p>
            </div>
          </div>
        </div>



        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-3 bg-gray-50 rounded-lg">
              <BookOpen className="w-6 h-6 text-slate-700" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Enseignants</p>
              <p className="text-2xl font-bold text-gray-900">{enseignants.length}</p>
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
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filière
              </label>
              <select
                value={selectedFiliere}
                onChange={(e) => setSelectedFiliere(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Toutes les filières</option>
                {filieres.map(filiere => (
                  <option key={filiere.id} value={filiere.nom}>
                    {filiere.nom}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Option
              </label>
              <select
                value={selectedOption}
                onChange={(e) => setSelectedOption(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
                disabled={!selectedFiliere}
              >
                <option value="">Toutes les options</option>
                {options
                  .filter((option: Option) => !selectedFiliere || option.filiere?.nom === selectedFiliere)
                  .map((option: Option) => (
                    <option key={option.id} value={option.nom}>
                      {option.nom}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Niveau
              </label>
              <select
                value={selectedNiveau}
                onChange={(e) => setSelectedNiveau(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Tous les niveaux</option>
                {niveaux.map(niveau => (
                  <option key={niveau} value={niveau}>
                    {niveau}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Semestre
              </label>
              <select
                value={selectedSemestre}
                onChange={(e) => setSelectedSemestre(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
              >
                <option value="">Tous les semestres</option>
                {semestres.map(semestre => (
                  <option key={semestre} value={semestre}>
                    Semestre {semestre}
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
                  placeholder="Rechercher par code, intitulé ou enseignant..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-400 focus:border-slate-400"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tableau des cours */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Intitulé
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Enseignant
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Filière
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Option
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Niveau
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Semestre
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={8} className="px-6 py-8 text-center text-sm text-gray-400">Chargement en cours...</td></tr>
              ) : filteredCourses.map((course) => (
                <tr key={course.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {course.code}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {course.intitule}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {course.enseignant ? `${course.enseignant.nom} ${course.enseignant.prenom}` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {(course.filieres || []).map(f => f.code).join(', ') || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {(course.options || []).map(o => o.code).join(', ') || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-slate-800">
                      {course.niveau}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-slate-800">
                      S{course.semestre}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setSelectedCourseId(course.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingCourseId(course.id)}
                        className="text-slate-700 hover:text-slate-900"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(course.id)}
                        className="text-slate-700 hover:text-slate-900"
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

        {!loading && filteredCourses.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun cours trouvé</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || selectedFiliere || selectedNiveau || selectedSemestre
                ? 'Essayez de modifier vos filtres'
                : 'Commencez par ajouter des cours'}
            </p>
          </div>
        )}
      </div>

      {/* Add Course Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Ajouter un cours"
      >
        <AddCourseForm
          onSubmit={handleAddCourseSubmit}
          onCancel={() => setShowAddModal(false)}
          filieres={filieres}
          options={options}
          teachers={enseignants}
        />
      </Modal>

      {/* Course Detail View */}
      {selectedCourseId && (
        <CourseDetailView
          courseId={selectedCourseId}
          onClose={() => setSelectedCourseId(null)}
        />
      )}

      {/* Edit Course Modal */}
      {editingCourseId && (
        <Modal
          isOpen={true}
          onClose={() => setEditingCourseId(null)}
          title="Modifier un cours"
        >
          <EditCourseForm
            courseId={editingCourseId}
            initialCourse={courses.find(c => c.id === editingCourseId)}
            filieres={filieres}
            options={options}
            teachers={enseignants}
            onSubmit={handleEditCourseSubmit}
            onCancel={() => setEditingCourseId(null)}
          />
        </Modal>
      )}
    </div>
  );
}





